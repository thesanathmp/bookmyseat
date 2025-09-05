import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getEventById } from '@/lib/mongodb-direct';

export async function GET(_req: Request, { params }: { params: { id: string }}) {
  try {
    // Try Mongo first
    try {
      const ev = await getEventById(params.id);
      if (ev) return NextResponse.json(ev);
    } catch {}

    // Fallback to Prisma
    const pe = await prisma.event.findUnique({ where: { id: params.id } });
    if (!pe) return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    return NextResponse.json(pe);
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to fetch event', message: error?.message || 'Unknown error' }, { status: 500 });
  }
}


