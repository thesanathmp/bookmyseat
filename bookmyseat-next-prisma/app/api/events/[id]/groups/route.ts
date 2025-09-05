
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(_req: Request, { params }: { params: { id: string }}) {
  const list = await prisma.seatGroup.findMany({ where: { eventId: params.id } });
  return NextResponse.json(list);
}

export async function POST(req: Request, { params }: { params: { id: string }}) {
  const body = await req.json();
  const g = await prisma.seatGroup.create({ data: { name: body.name, price: Number(body.price), eventId: params.id, seats: body.seats||[] } });
  return NextResponse.json(g);
}
