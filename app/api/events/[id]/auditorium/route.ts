
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(_req: Request, { params }: { params: { id: string }}) {
  try {
    const ev = await prisma.event.findUnique({ where: { id: params.id } });
    if(!ev) return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    
    const aud = await prisma.auditorium.findUnique({ where: { id: ev.auditoriumId } });
    if(!aud) return NextResponse.json({ error: 'Auditorium not found' }, { status: 404 });
    
    // Return the auditorium with rows as JSON
    return NextResponse.json({
      id: aud.id,
      name: aud.name,
      layoutType: aud.layoutType,
      curved: aud.curved,
      rows: aud.rows // This is already JSON
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch auditorium' }, { status: 500 });
  }
}
