import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { verifyToken } from '@/lib/auth';

// Force dynamic rendering
export const dynamic = 'force-dynamic';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const decoded = token ? verifyToken(token) : null;
    if (!decoded || decoded.role !== 'ORGANISER' || !decoded.orgId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const events = await prisma.event.findMany({
      where: { orgId: String(decoded.orgId) },
      select: {
        id: true,
        name: true,
        date: true,
        auditoriumId: true,
        orgId: true
      },
      orderBy: {
        date: 'desc'
      }
    });

    return NextResponse.json({ events });

  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}