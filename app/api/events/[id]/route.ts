import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getEventById, softDeleteEvent } from '@/lib/mongodb-direct';
import { MongoClient, ObjectId } from 'mongodb';
import { verifyToken } from '@/lib/auth';

const dbUrl = process.env.DATABASE_URL as string;
if (!dbUrl) {
  throw new Error('DATABASE_URL is required');
}
const client = new MongoClient(dbUrl);

export async function GET(req: Request, { params }: { params: { id: string }}) {
  try {
    // Organiser scope: if organiser token provided, enforce orgId ownership
    const hdr = req.headers.get('authorization') || '';
    const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : '';
    const decoded = token ? verifyToken(token) : null;

    // Try Mongo first
    try {
      const ev = await getEventById(params.id);
      if (ev) {
        if (decoded && decoded.role === 'ORGANISER' && ev.orgId && String(ev.orgId) !== String(decoded.orgId || '')) {
          return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }
        return NextResponse.json(ev);
      }
    } catch {}

    // Fallback to Prisma
    const pe = await prisma.event.findUnique({ where: { id: params.id } });
    if (!pe) return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    if (decoded && decoded.role === 'ORGANISER' && (pe as any).orgId && String((pe as any).orgId) !== String(decoded.orgId || '')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    return NextResponse.json(pe);
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to fetch event', message: error?.message || 'Unknown error' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string }}) {
  try {
    const hdr = req.headers.get('authorization');
    if (!hdr) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : '';
    
    // Verify token and check if user is authorized
    const decoded = verifyToken(token);
    if (!decoded || decoded.role !== 'ORGANISER' || !decoded.orgId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get event to check ownership
    const event = await getEventById(params.id);
    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    // Check if user owns this event
    if (event.orgId && String(event.orgId) !== String(decoded.orgId)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Perform soft delete
    const result = await softDeleteEvent(params.id);
    if (result.matchedCount === 0) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }
    
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: 'Failed to delete event', message: e?.message }, { status: 500 });
  }
}


