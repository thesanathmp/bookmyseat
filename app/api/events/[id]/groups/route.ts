
// import { NextResponse } from 'next/server';
// import { listSeatGroupsByEventId, createSeatGroup, getEventById } from '@/lib/mongodb-direct';
// import { verifyToken } from '@/lib/auth';

// export async function GET(req: Request, { params }: { params: { id: string }}) {
//   const hdr = req.headers.get('authorization') || '';
//   const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : '';
//   const decoded = token ? verifyToken(token) : null;
//   if (decoded && decoded.role === 'ORGANISER') {
//     try {
//       const ev = await getEventById(params.id);
//       if (ev && ev.orgId && String(ev.orgId) !== String(decoded.orgId || '')) {
//         return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
//       }
//     } catch {}
//   }
//   const list = await listSeatGroupsByEventId(params.id);
//   return NextResponse.json(list);
// }

// export async function POST(req: Request, { params }: { params: { id: string }}) {
//   const hdr = req.headers.get('authorization') || '';
//   const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : '';
//   const decoded = token ? verifyToken(token) : null;
//   if (!decoded || decoded.role !== 'ORGANISER') {
//     return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
//   }
//   try {
//     const ev = await getEventById(params.id);
//     if (!ev) return NextResponse.json({ error: 'Event not found' }, { status: 404 });
//     if (ev.orgId && String(ev.orgId) !== String(decoded.orgId || '')) {
//       return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
//     }
//   } catch {}
//   const body = await req.json();
//   const g = await createSeatGroup({ name: body.name, price: Number(body.price), eventId: params.id, seats: body.seats||[] });
//   return NextResponse.json(g);
// }
