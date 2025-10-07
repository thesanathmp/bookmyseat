import { NextRequest, NextResponse } from 'next/server';
import { MongoClient, ObjectId } from 'mongodb';
import {  JWTPayload } from '@/lib/auth';
import { verify } from '@/lib/verifytoken';

const dbUrl = process.env.DATABASE_URL as string;
if (!dbUrl) {
  throw new Error('DATABASE_URL is required');
}
const client = new MongoClient(dbUrl);

export async function POST(request: NextRequest) {
  try {
    const { bookingId, bookingNumber, eventId, type, entryCount } = await request.json();
    const authHeader = request.headers.get('authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Authorization token required' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const decoded = verify(token);
    
    if (!decoded) {
      return NextResponse.json(
        { error: 'Invalid token', code: 'INVALID_TOKEN' },
        { status: 401 }
      );
    }

    // Verify gate keeper has access to this event
    if (decoded["role"] === 'GATEKEEPER' && decoded["eventId"] !== eventId) {
      return NextResponse.json(
        { error: 'Access denied to this event' },
        { status: 403 }
      );
    }

    if ((!bookingId && (bookingNumber === undefined || bookingNumber === null)) || !eventId || !type) {
      return NextResponse.json(
        { error: 'Booking identifier (bookingId or bookingNumber), event ID, and scan type are required' },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db('bookmyseat');

    // Resolve booking either by bookingId or by bookingNumber scoped to the event
    let booking: any = null;
    if (bookingId) {
      booking = await db.collection('Booking').findOne({ bookingId });
    } else {
      // bookingNumber path: ensure we constrain by eventId (string or ObjectId)
      const eventIdVariants: any[] = [String(eventId)];
      try { eventIdVariants.push(new ObjectId(String(eventId))); } catch {}
      // bookingNumber could be string in DB in some old docs; try both numeric and string
      const bookingNumberVariants: any[] = [Number(bookingNumber)];
      if (String(bookingNumber) !== String(Number(bookingNumber))) {
        bookingNumberVariants.push(String(bookingNumber));
      }
      booking = await db.collection('Booking').findOne({
        eventId: { $in: eventIdVariants },
        bookingNumber: { $in: bookingNumberVariants }
      });
    }

    if (!booking) {
      return NextResponse.json(
        { error: 'Invalid booking or booking not found for this event' },
        { status: 404 }
      );
    }

    // Validate the event association using string comparison to handle ObjectId vs string
    const bookingEventId = String((booking as any).eventId || '');
    if (bookingEventId && bookingEventId !== String(eventId)) {
      return NextResponse.json(
        { error: 'Ticket belongs to a different event' },
        { status: 403 }
      );
    }

    // Note: Allow scanning and entry even if booking is not paid.
    // We'll continue to return the booking status so the client can display warnings.

    // Get all existing scans for this booking
    const existingScans = await db.collection('Scan').find({
      bookingId: booking.bookingId,
      eventId,
      type: 'IN'
    }).toArray();

    const totalSeats = booking.seats.length;
    const enteredCount = existingScans.length;
    const remainingCount = totalSeats - enteredCount;

    // Normalize monetary fields to numbers and compute remaining
    const totalAmount = Number((booking as any).total ?? 0);
    const paidAmount = Number((booking as any).paid ?? 0);
    const totalPaise = Math.round(totalAmount * 100);
    const paidPaise = Math.round(paidAmount * 100);
    const remainingPaise = Math.max(0, totalPaise - paidPaise);
    const remainingAmount = remainingPaise / 100;

    // If this is a status check, return info without creating scans
    if (type === 'STATUS') {
      const statusValue = remainingCount === 0 ? 'FULLY_ENTERED' : (enteredCount > 0 ? 'PARTIALLY_ENTERED' : 'NOT_ENTERED');
      return NextResponse.json({
        success: true,
        message: 'Status fetched successfully',
        booking: {
          bookingId: booking.bookingId,
          bookingNumber: (booking as any).bookingNumber,
          name: booking.name,
          phone: booking.phone,
          seats: booking.seats,
          total: totalAmount,
          paid: paidAmount,
          remaining: remainingAmount,
          status: booking.status,
          showAmount: (booking as any).showAmount !== false,
          showUnPaidStatus: (booking as any).showUnPaidStatus === true
        },
        entryStatus: {
          status: statusValue,
          totalSeats,
          enteredCount,
          remainingCount
        }
      });
    }

    // Check if all people have already entered
    if (type === 'IN' && enteredCount >= totalSeats) {
      return NextResponse.json(
        { 
          error: 'All guests have already entered',
          status: 'FULLY_ENTERED',
          totalSeats,
          enteredCount,
          remainingCount: 0,
          scanTime: existingScans[existingScans.length - 1]?.createdAt
        },
        { status: 409 }
      );
    }

    // Create scan record(s)
    let entryCountToProcess = entryCount || 1;
    // Do not allow processing more than remaining
    if (entryCountToProcess > remainingCount) {
      entryCountToProcess = remainingCount;
    }
    const scanResults = [];
    
    for (let i = 0; i < entryCountToProcess; i++) {
      const scanResult = await db.collection('Scan').insertOne({
        bookingId,
        eventId,
        type,
        createdAt: new Date()
      });
      scanResults.push(scanResult);
    }

    // Calculate new entry status after this scan
    const newEnteredCount = enteredCount + entryCountToProcess;
    const newRemainingCount = totalSeats - newEnteredCount;
    const entryStatus = newRemainingCount === 0 ? 'FULLY_ENTERED' : 'PARTIALLY_ENTERED';

    return NextResponse.json({
      success: true,
      message: `${type === 'IN' ? 'Entry' : 'Exit'} recorded successfully`,
      booking: {
        bookingId: booking.bookingId,
        bookingNumber: (booking as any).bookingNumber,
        name: booking.name,
        phone: booking.phone,
        seats: booking.seats,
        total: totalAmount,
        paid: paidAmount,
        remaining: remainingAmount,
        status: booking.status,
        showAmount: (booking as any).showAmount !== false,
        showUnPaidStatus: (booking as any).showUnPaidStatus === true
      },
      scan: {
        id: scanResults[0].insertedId.toString(),
        type: type,
        createdAt: new Date(),
        entryCount: entryCountToProcess
      },
      entryStatus: {
        status: entryStatus,
        totalSeats,
        enteredCount: newEnteredCount,
        remainingCount: newRemainingCount
      }
    });

  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}