import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { comparePass, signToken } from '@/lib/auth';

export async function POST(req: Request) {
  const { email, password } = await req.json();
  const u = await prisma.user.findUnique({ where: { email } });
  if (!u || u.role !== 'STAFF' || u.status !== 'ACTIVE' || !comparePass(password, u.password)) {
    return NextResponse.json({ error: 'Invalid' }, { status: 401 });
  }
  const token = signToken({ id: u.id, role: u.role, orgId: u.orgId });
  return NextResponse.json({ token });
}


