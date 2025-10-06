// import { NextResponse } from 'next/server';
// import { createAuditorium } from '@/lib/mongodb-direct';

// export async function POST(req: Request) {
//   try {
//     // Extract bearer token and verify
//     const hdr = req.headers.get('authorization') || '';
//     const xhdr = req.headers.get('x-auth-token') || '';
//     // Single-tenant: allow unauthenticated creation during editor flow
//     const token = hdr && hdr.startsWith('Bearer ') ? hdr.slice(7) : (xhdr || '');
//     const verified: any = token ? verifyToken(token) : null;

//     const body = await req.json();
    
//     const { name, rows, layoutType, curved, priceCategories, headerAlignments, rightOffset } = body;

//     // Validate required fields
//     if (!name || !rows || !Array.isArray(rows)) {
//       return NextResponse.json({ 
//         error: 'Invalid data: name and rows are required',
//         received: { name: !!name, rows: Array.isArray(rows) }
//       }, { status: 400 });
//     }

//     // Single-tenant: orgId optional
//     const orgId = verified?.orgId ?? null;

//     // Prepare auditorium data for direct MongoDB insertion
//     const auditoriumData = {
//       name,
//       orgId,
//       layoutType: layoutType || 'sectioned',
//       curved: layoutType === 'sectioned' ? true : !!curved,
//       rows: rows, // Store as JSON
//       priceCategories: priceCategories?.map((cat: any) => ({
//         name: cat.name,
//         price: cat.price
//       })) || [],
//       headerAlignments: headerAlignments || [],
//       rightOffset: rightOffset || 0
//     };

//     // Create auditorium using direct MongoDB operations
//     const result = await createAuditorium(auditoriumData);
//     return NextResponse.json({ 
//       id: result.insertedId,
//       name: auditoriumData.name,
//       orgId: auditoriumData.orgId,
//       layoutType: auditoriumData.layoutType,
//       curved: auditoriumData.curved,
//       rows: auditoriumData.rows,
//       priceCategories: auditoriumData.priceCategories,
//       headerAlignments: auditoriumData.headerAlignments,
//       rightOffset: auditoriumData.rightOffset
//     });
    
//   } catch (error: any) {
//     return NextResponse.json({ 
//       error: 'Failed to create auditorium',
//       details: error.message
//     }, { status: 500 });
//   }
// }
