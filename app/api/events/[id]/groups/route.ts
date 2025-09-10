
import { NextResponse } from 'next/server';
import { listSeatGroupsByEventId, createSeatGroup } from '@/lib/mongodb-direct';

export async function GET(_req: Request, { params }: { params: { id: string }}) {
  const list = await listSeatGroupsByEventId(params.id);
  return NextResponse.json(list);
}

export async function POST(req: Request, { params }: { params: { id: string }}) {
  const body = await req.json();
  const g = await createSeatGroup({ name: body.name, price: Number(body.price), eventId: params.id, seats: body.seats||[] });
  return NextResponse.json(g);
}
