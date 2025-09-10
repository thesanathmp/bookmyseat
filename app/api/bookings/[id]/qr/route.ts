
import { NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { getBookingByBookingId, getEventById } from '@/lib/mongodb-direct';
import { prisma } from '@/lib/prisma';
import { createCanvas, loadImage } from 'canvas';
import { readFileSync } from 'fs';
import { join } from 'path';

// Force dynamic rendering
export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: { id: string }}) {
  let b = await getBookingByBookingId(params.id);
  if (!b) {
    b = await prisma.booking.findUnique({ where: { bookingId: params.id } }) as any;
  }
  if (!b) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  let eventName: string | undefined = (b as any).eventName;
  if (!eventName && b.eventId) {
    try {
      const ev = await getEventById(b.eventId as any);
      if (ev && (ev as any).name) eventName = (ev as any).name;
    } catch {}
  }
  const payload = { bookingId: b.bookingId, name: b.name, seats: b.seats, eventId: b.eventId, eventName, status: b.status };
  
  try {
    // Generate QR code
    const qrDataURL = await QRCode.toDataURL(JSON.stringify(payload), { 
      width: 400,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });
    
    // Create canvas with extra space at top for logo
    const canvas = createCanvas(400, 500); // 400 width, 500 height (100px extra at top)
    const ctx = canvas.getContext('2d');
    
    // Fill background with white
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 400, 500);
    
    // Draw QR code below the logo area
    const qrImage = await loadImage(qrDataURL);
    ctx.drawImage(qrImage, 0, 100, 400, 400); // Start QR code at y=100
    
    // Load and draw app icon logo at the top
    try {
      const logoPath = join(process.cwd(), 'public', 'app-icon.png');
      const logoBuffer = readFileSync(logoPath);
      const logoImage = await loadImage(logoBuffer);
      
      // Calculate logo size and position (top-center)
      const logoSize = 100; // Increased from 60 to 80
      const logoX = (400 - logoSize) / 2; // Center horizontally
      const logoY = 20; // Position at top with some margin
      
      // Draw logo
      ctx.drawImage(logoImage, logoX, logoY, logoSize, logoSize);
    } catch (logoError) {
      console.log('Could not load logo, generating QR code without logo:', logoError);
    }
    
    // Convert canvas to buffer
    const buffer = canvas.toBuffer('image/png');
    return new Response(buffer as any, { headers: { 'Content-Type': 'image/png' } });
    
  } catch (error) {
    console.error('Error generating QR code with logo:', error);
    // Fallback to simple QR code without logo
    const png = await QRCode.toBuffer(JSON.stringify(payload), { width: 512 });
    return new Response(png as any, { headers: { 'Content-Type': 'image/png' } });
  }
}
