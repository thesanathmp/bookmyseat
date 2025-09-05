
import { NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { getBookingByBookingId, getEventById } from '@/lib/mongodb-direct';
import { prisma } from '@/lib/prisma';

export async function GET(_req: Request, { params }: { params: { id: string }}) {
  let b = await getBookingByBookingId(params.id);
  if (!b) {
    b = await prisma.booking.findUnique({ where: { bookingId: params.id } }) as any;
  }
  if (!b) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  let eventName: string | undefined = (b as any).eventName;
  if (!eventName && b.eventId) {
    try {
      const ev = await getEventById(b.eventId as any);
      if (ev && (ev as any).name) eventName = (ev as any).name;
    } catch {}
  }
  const payload = { bookingId: b.bookingId, name: b.name, seats: b.seats, eventId: b.eventId, eventName, status: b.status };
  const png = await QRCode.toBuffer(JSON.stringify(payload), { width: 512 });
  return new NextResponse(png, { headers: { 'Content-Type': 'image/png' } });
}
