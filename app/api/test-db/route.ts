import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    // Test Prisma connection
    const userCount = await prisma.user.count();
    
    // Get all users
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        name: true
      }
    });
    
    return NextResponse.json({
      success: true,
      userCount,
      users,
      message: 'Database connection successful'
    });
    
  } catch (error) {
    return NextResponse.json(
      { 
        success: false, 
        error: error.message,
        message: 'Database connection failed'
      },
      { status: 500 }
    );
  }
}

