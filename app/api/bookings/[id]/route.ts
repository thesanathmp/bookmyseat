
import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { deleteBookingByBookingId, getBookingByBookingId, getEventById } from '@/lib/mongodb-direct';

export async function GET(_req: Request, { params }: { params: { id: string }}) {
  try {
    const booking = await getBookingByBookingId(params.id);
    if (!booking) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    // Enrich booking with eventName if possible
    if (!booking.eventName && booking.eventId) {
      try {
        const ev = await getEventById(booking.eventId);
        if (ev && (ev.name || ev.title)) {
          (booking as any).eventName = ev.name || ev.title;
        }
      } catch {}
    }
    
    return NextResponse.json(booking);
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to fetch booking', message: error?.message || 'Unknown error' }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: { id: string }}) {
  try {
    const body = await req.json();
    const { status, total, remaining, showUnPaidStatus } = body;
    
    // Validate status if provided
    if (status && !['PAID', 'PENDING'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status. Must be PAID or PENDING' }, { status: 400 });
    }

    // Update in MongoDB
    const { MongoClient } = await import('mongodb');
    const uri = process.env.DATABASE_URL as string;
    if (!uri) {
      return NextResponse.json({ error: 'Database Configuration Error', message: 'DATABASE_URL is not set' }, { status: 500 });
    }
    const client = new MongoClient(uri);
    await client.connect();
    const db = client.db();
    const collection = db.collection('Booking');
    
    // Build update object with only provided fields
    const updateFields: any = { updatedAt: new Date() };
    if (status !== undefined) updateFields.status = status;
    if (total !== undefined) updateFields.total = Number(total);
    if (remaining !== undefined) updateFields.remaining = Number(remaining);
    if (showUnPaidStatus !== undefined) updateFields.showUnPaidStatus = Boolean(showUnPaidStatus);
    
    const result = await collection.updateOne(
      { bookingId: params.id },
      { $set: updateFields }
    );
    
    if (result.matchedCount === 0) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }
    
    return NextResponse.json({ success: true, updated: true, fields: updateFields });
  } catch (error: any) {
    return NextResponse.json({ 
      error: 'Failed to update booking', 
      message: error?.message || 'Unknown error' 
    }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string }}) {
  try {
    const hdr = req.headers.get('authorization') || '';
    const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : '';
    const verified: any = verifyToken(token);
    if (!verified || verified.role !== 'ORGANISER') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const result = await deleteBookingByBookingId(params.id);
    if (result.deletedCount === 0) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    return NextResponse.json({ ok: true, deleted: result.deletedCount });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to delete booking', message: error?.message || 'Unknown error' }, { status: 500 });
  }
}
