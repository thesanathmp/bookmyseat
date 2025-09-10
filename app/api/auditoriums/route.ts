
import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
// import { prisma } from '@/lib/prisma';
import { createAuditorium as mongoCreateAuditorium, getAuditoriums as mongoGetAuditoriums } from '@/lib/mongodb-direct';

export async function POST(req: Request) {
  try {
    // Read token from Authorization or x-auth-token
    const hdr = req.headers.get('authorization') || '';
    const xhdr = req.headers.get('x-auth-token') || '';
    const token = hdr && hdr.startsWith('Bearer ') ? hdr.slice(7) : (xhdr || '');

    const verified: any = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'ORGANISER') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { name, rows, layoutType, curved, priceCategories, headerAlignments, rightOffset } = body;

    if (!name || !rows || !Array.isArray(rows)) {
      return NextResponse.json({ 
        error: 'Invalid data: name and rows are required',
        received: { name: !!name, rows: Array.isArray(rows) }
      }, { status: 400 });
    }

    // Require orgId from verified token
    const orgId = (verified && verified.orgId) ? verified.orgId : null;
    if (!orgId) {
      return NextResponse.json({ error: 'Missing orgId in token' }, { status: 400 });
    }

    const auditoriumData = {
      name,
      orgId,
      layoutType: layoutType || 'sectioned',
      curved: layoutType === 'sectioned' ? true : !!curved,
      rows,
      priceCategories: (priceCategories || []).map((cat: any) => ({ name: cat.name, price: cat.price })),
      headerAlignments: headerAlignments || [],
      rightOffset: rightOffset || 0
    };

    const result = await mongoCreateAuditorium(auditoriumData);

    return NextResponse.json({ 
      id: result.insertedId,
      name: auditoriumData.name,
      orgId: auditoriumData.orgId,
      layoutType: auditoriumData.layoutType,
      curved: auditoriumData.curved,
      rows: auditoriumData.rows,
      priceCategories: auditoriumData.priceCategories,
      headerAlignments: auditoriumData.headerAlignments,
      rightOffset: auditoriumData.rightOffset
    });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to create auditorium', details: error?.message }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    // Single-tenant: return all auditoriums regardless of orgId
    const auditoriums = await mongoGetAuditoriums();
    return NextResponse.json(auditoriums || []);
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to fetch auditoriums' }, { status: 500 });
  }
}
