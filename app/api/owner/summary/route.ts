
// import { NextResponse } from 'next/server';
// import { prisma } from '@/lib/prisma';
// import { verifyToken } from '@/lib/auth';

// export async function GET(req: Request) {
//   const hdr = req.headers.get('authorization')||'';
//   const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : '';
//   const verified:any = verifyToken(token);
//   if (!verified || verified.role !== 'OWNER') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
//   const events = await prisma.event.count();
//   const bookings = await prisma.booking.count();
//   const sum = await prisma.booking.aggregate({ _sum: { paid: true as any } });
//   return NextResponse.json({ events, bookings, totalPaid: sum._sum.paid || 0 });
// }
