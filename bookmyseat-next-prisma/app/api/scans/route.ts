
import { NextResponse } from 'next/server';
import { getBookingByBookingId, createScan, getLastScan } from '@/lib/mongodb-direct';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    
    // Find booking in MongoDB
    const booking = await getBookingByBookingId(body.bookingId);
    
    if (!booking) {
      return NextResponse.json({ error: 'Invalid booking' }, { status: 404 });
    }

    // Get last scan from MongoDB
    const lastScan = await getLastScan(booking.bookingId);
    
    // Determine next scan type
    const nextType = !lastScan || lastScan.type === 'OUT' ? 'IN' : 'OUT';
    
    // Create new scan in MongoDB
    const scanData = {
      bookingId: booking.bookingId,
      eventId: booking.eventId,
      type: nextType
    };
    
    const scanResult = await createScan(scanData);
    
    return NextResponse.json({ 
      nextType, 
      log: { 
        id: scanResult.insertedId,
        ...scanData,
        createdAt: new Date()
      } 
    });
  } catch (error: any) {
    console.error('Scan API Error:', error);
    return NextResponse.json({ 
      error: 'Server error', 
      message: error?.message || 'Unknown error occurred' 
    }, { status: 500 });
  }
}
