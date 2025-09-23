
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getEventById, getAuditoriumById } from '@/lib/mongodb-direct';
import { verifyToken } from '@/lib/auth';

export async function GET(req: Request, { params }: { params: { id: string }}) {
  try {
    const hdr = req.headers.get('authorization') || '';
    const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : '';
    const decoded = token ? verifyToken(token) : null;
    // Try MongoDB first
    try {
      const ev = await getEventById(params.id);
      if (ev && ev.auditoriumId) {
        if (decoded && decoded.role === 'ORGANISER' && ev.orgId && String(ev.orgId) !== String(decoded.orgId || '')) {
          return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }
        const aud = await getAuditoriumById(ev.auditoriumId);
        if (aud) {
          return NextResponse.json({
            id: aud._id || aud.id,
            name: aud.name,
            layoutType: aud.layoutType,
            curved: aud.curved,
            rows: aud.rows, // This is already JSON
            headerAlignments: aud.headerAlignments || [],
            rightOffset: aud.rightOffset || 0
          });
        }
      }
    } catch {}

    // Fallback to Prisma
    const ev = await prisma.event.findUnique({ where: { id: params.id } });
    if(!ev) return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    if (decoded && decoded.role === 'ORGANISER' && (ev as any).orgId && String((ev as any).orgId) !== String(decoded.orgId || '')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    
    const aud = await prisma.auditorium.findUnique({ where: { id: ev.auditoriumId } });
    if(!aud) return NextResponse.json({ error: 'Auditorium not found' }, { status: 404 });
    
    // Return the auditorium with rows as JSON
    return NextResponse.json({
      id: aud.id,
      name: aud.name,
      layoutType: aud.layoutType,
      curved: aud.curved,
      rows: aud.rows, // This is already JSON
      headerAlignments: aud.headerAlignments || [],
      rightOffset: aud.rightOffset || 0
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch auditorium' }, { status: 500 });
  }
}
