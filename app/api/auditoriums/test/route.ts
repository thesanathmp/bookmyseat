import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function POST(req: Request) {
  try {
    const body = await req.json();
    
    const { name, rows, layoutType, curved, priceCategories } = body;

    // Validate required fields
    if (!name || !rows || !Array.isArray(rows)) {
      return NextResponse.json({ 
        error: 'Invalid data: name and rows are required',
        received: { name: !!name, rows: Array.isArray(rows) }
      }, { status: 400 });
    }

    // Create auditorium with price categories using Prisma (no auth required for testing)
    const auditorium = await prisma.auditorium.create({
      data: {
        name,
        orgId: null, // No org for test
        layoutType: layoutType || 'sectioned',
        curved: curved || false,
        rows: rows, // Store as JSON
        priceCategories: {
          create: priceCategories?.map((cat: any) => ({
            name: cat.name,
            price: cat.price
          })) || []
        }
      },
      include: {
        priceCategories: true
      }
    });
    return NextResponse.json({ 
      id: auditorium.id,
      name: auditorium.name,
      layoutType: auditorium.layoutType,
      curved: auditorium.curved,
      rows: auditorium.rows,
      priceCategories: auditorium.priceCategories
    });
    
  } catch (error) {
    return NextResponse.json({ 
      error: 'Failed to create auditorium',
      details: error.message,
      code: error.code
    }, { status: 500 });
  }
}