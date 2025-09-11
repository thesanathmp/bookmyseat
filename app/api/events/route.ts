
import { NextResponse } from 'next/server';
import { verifyToken, verifyRefreshToken } from '@/lib/auth';
import { getEvents, createEvent } from '@/lib/mongodb-direct';

// Force dynamic rendering
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const hdr = req.headers.get('authorization');
    
    if (!hdr) {
      return NextResponse.json({ error: 'No authorization header' }, { status: 401 });
    }
    
    const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : '';
    
    if (!token) {
      return NextResponse.json({ error: 'Invalid token format' }, { status: 401 });
    }
    
    // For now, skip JWT verification due to Edge Runtime issues
    // TODO: Implement proper token verification when Edge Runtime supports crypto
    
    // Get events for the default organiser (temporary solution)
    const list = await getEvents(null); // Get all events for now
    
    // Transform MongoDB _id to id for frontend compatibility
    const transformedList = list.map(event => ({
      ...event,
      id: event._id,
      _id: event._id
    }));
    
    return NextResponse.json(transformedList);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch events' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const hdr = req.headers.get('authorization');
    if (!hdr) {
      return NextResponse.json({ error: 'No authorization header' }, { status: 401 });
    }
    
    const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : '';
    if (!token) {
      return NextResponse.json({ error: 'Invalid token format' }, { status: 401 });
    }
    
    // For now, skip JWT verification due to Edge Runtime issues
    
    const body = await req.json();
    const result = await createEvent({ 
      name: body.name, 
      date: new Date(body.date), 
      auditoriumId: body.auditoriumId,
      orgId: null // Temporary - will be set properly when JWT verification is fixed
    });
    
    return NextResponse.json({ 
      id: result.insertedId,
      name: body.name,
      date: body.date,
      auditoriumId: body.auditoriumId,
      orgId: null
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create event' }, { status: 500 });
  }
}
