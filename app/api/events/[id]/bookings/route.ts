import { NextRequest, NextResponse } from 'next/server';

import jwt from 'jsonwebtoken';
import { getEventById } from '@/lib/mongodb-direct';
import { listBookingsByEventId } from '@/lib/mongodb-direct';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const eventId = params.id;
    const authHeader = request.headers.get('authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Authorization token required' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret') as any;
      
      // Verify gate keeper has access to this event
      if (decoded.role === 'GATEKEEPER' && decoded.eventId !== eventId) {
        return NextResponse.json(
          { error: 'Access denied to this event' },
          { status: 403 }
        );
      }
      // Verify organiser only accesses their own event
      if (decoded.role === 'ORGANISER') {
        try {
          const ev = await getEventById(eventId);
          if (ev && ev.orgId && String(ev.orgId) !== String(decoded.orgId || '')) {
            return NextResponse.json(
              { error: 'Forbidden: event does not belong to organiser' },
              { status: 403 }
            );
          }
        } catch {}
      }
    } catch (error) {
      return NextResponse.json(
        { error: 'Invalid token', err: error.toString() },
        { status: 401 }
      );
    }

    // Get all bookings for this event using MongoDB
    const bookings = await listBookingsByEventId(eventId);

    return NextResponse.json(bookings);

  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}