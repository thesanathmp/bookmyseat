import { NextRequest, NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import jwt from 'jsonwebtoken';

const dbUrl = process.env.DATABASE_URL as string;
if (!dbUrl) {
  throw new Error('DATABASE_URL is required');
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const eventId = params.id as string;
  const authHeader = _req.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const token = authHeader.slice(7);
  try {
    jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret');
  } catch {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
  }

  const client = new MongoClient(dbUrl);
  try {
    await client.connect();
    const db = client.db('bookmyseat');

    // Aggregate IN scans by bookingId for this event
    const scans = await db.collection('Scan').aggregate([
      { $match: { eventId, type: 'IN' } },
      { $sort: { createdAt: 1 } },
      { $group: { _id: '$bookingId', enteredCount: { $sum: 1 }, lastScanAt: { $max: '$createdAt' } } },
      { $project: { bookingId: '$_id', enteredCount: 1, lastScanAt: 1, _id: 0 } }
    ]).toArray();

    // Fetch bookings for these bookingIds (plus allow empty result)
    const bookingIds = scans.map((s: any) => s.bookingId);
    const bookings = bookingIds.length ? await db.collection('Booking').find({ bookingId: { $in: bookingIds } }).toArray() : [];
    const byId: Record<string, any> = {};
    bookings.forEach(b => { byId[b.bookingId] = b; });

    const rows = scans.map((s: any) => {
      const b = byId[s.bookingId] || {} as any;
      const totalSeats = Array.isArray(b.seats) ? b.seats.length : 0;
      const remainingCount = Math.max(0, totalSeats - (s.enteredCount || 0));
      const entryStatus = remainingCount === 0 ? 'FULLY_ENTERED' : (s.enteredCount > 0 ? 'PARTIALLY_ENTERED' : 'NOT_ENTERED');
      return {
        bookingId: s.bookingId,
        name: b.name || '',
        phone: b.phone || '',
        seats: b.seats || [],
        totalSeats,
        enteredCount: s.enteredCount || 0,
        remainingCount,
        status: entryStatus,
        lastScanAt: s.lastScanAt || null
      };
    });

    return NextResponse.json({ ok: true, scans: rows });
  } catch (err: any) {
    console.error('scans fetch error', err);
    return NextResponse.json({ error: 'Failed to fetch scans' }, { status: 500 });
  } finally {
    await client.close();
  }
}


