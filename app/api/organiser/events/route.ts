import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

// Force dynamic rendering
export const dynamic = 'force-dynamic';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    // For now, we'll get all events. In a real app, this should be filtered by organiser
    const events = await prisma.event.findMany({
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
    console.error('Get organiser events error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}