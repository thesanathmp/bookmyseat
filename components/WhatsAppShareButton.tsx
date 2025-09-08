'use client';

import React, { useState } from 'react';

interface Booking {
  bookingId: string;
  name: string;
  seats: string[];
  total: number;
  paid: number;
  remaining: number;
  status: string;
  eventName?: string;
  eventId?: string;
}

interface WhatsAppShareButtonProps {
  booking: Booking;
  phoneNumber?: string;
}

export default function WhatsAppShareButton({ booking, phoneNumber }: WhatsAppShareButtonProps) {
  const [isGenerating, setIsGenerating] = useState(false);

  const shareTicketWithQR = async () => {
    setIsGenerating(true);
    
    try {
      // Get the QR code image
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || window.location.origin;
      const qrImageUrl = `${baseUrl}/api/bookings/${booking.bookingId}/qr`;
      
      // Fetch the QR code image
      const response = await fetch(qrImageUrl);
      const qrBlob = await response.blob();
      
      // Create a download link for the QR code
      const qrUrl = URL.createObjectURL(qrBlob);
      
      // Create the message
      const ticketUrl = `${baseUrl}/ticket/${booking.bookingId}`;
      const message = `🎫 *Your Ticket Details*\n\n` +
        `📋 *Booking ID:* ${booking.bookingId}\n` +
        `👤 *Name:* ${booking.name}\n` +
        `📞 *Phone:* ${booking.phone || 'N/A'}\n` +
        `🎫 *Seats:* ${booking.seats.join(', ')}\n` +
        `💰 *Total:* ₹${booking.total}\n` +
        `✅ *Paid:* ₹${booking.paid}\n` +
        `⏳ *Remaining:* ₹${booking.remaining}\n\n` +
        `🔗 *View your ticket:* ${ticketUrl}\n\n` +
        `📱 *QR Code for entry:*\n` +
        `Please download and attach the QR code image from the ticket page.`;

      // Create WhatsApp URL
      const whatsappUrl = phoneNumber ? 
        `https://wa.me/${phoneNumber.replace(/[^0-9+]/g, '')}?text=${encodeURIComponent(message)}` : 
        `https://wa.me/?text=${encodeURIComponent(message)}`;

      // Try to use Web Share API if available (for mobile devices)
      if (navigator.share && navigator.canShare) {
        try {
          const shareData = {
            title: `Ticket ${booking.bookingId}`,
            text: message,
            url: ticketUrl,
            files: [new File([qrBlob], `ticket-${booking.bookingId}-qr.png`, { type: 'image/png' })]
          };
          
          if (navigator.canShare(shareData)) {
            await navigator.share(shareData);
            return;
          }
        } catch (shareError) {
          console.log('Web Share API failed, falling back to WhatsApp URL');
        }
      }

      // Fallback: Open WhatsApp and provide instructions
      window.open(whatsappUrl, '_blank');

      // Show enhanced instructions
      setTimeout(() => {
        const instructions = `📱 WhatsApp opened! To include the QR code:\n\n` +
          `**Option 1 - Download QR Code:**\n` +
          `1. Right-click on the QR code image above\n` +
          `2. Select "Save image as..." or "Download image"\n` +
          `3. In WhatsApp, click the attachment button (📎)\n` +
          `4. Select "Photo & Video Library" and choose the saved QR code\n\n` +
          `**Option 2 - Screenshot:**\n` +
          `1. Take a screenshot of the QR code above\n` +
          `2. In WhatsApp, attach the screenshot\n\n` +
          `**Option 3 - Share Link:**\n` +
          `The ticket link includes the QR code: ${ticketUrl}`;
        
        alert(instructions);
      }, 1000);

    } catch (error) {
      console.error('Error sharing ticket:', error);
      alert('Error sharing ticket. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadQRCode = async () => {
    try {
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || window.location.origin;
      const qrImageUrl = `${baseUrl}/api/bookings/${booking.bookingId}/qr`;
      
      const response = await fetch(qrImageUrl);
      const qrBlob = await response.blob();
      
      // Check if browser supports download attribute
      const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
      const isMacOS = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      
      if (isSafari || (isMacOS && !window.chrome)) {
        // Safari/macOS fallback: Open in new tab for manual save
        const url = URL.createObjectURL(qrBlob);
        const newWindow = window.open();
        if (newWindow) {
          newWindow.document.write(`
            <html>
              <head><title>QR Code - ${booking.bookingId}</title></head>
              <body style="margin:0; padding:20px; text-align:center; font-family: Arial, sans-serif;">
                <h2>QR Code for Booking ${booking.bookingId}</h2>
                <img src="${url}" style="max-width:100%; height:auto; border:1px solid #ccc;" />
                <p style="margin-top:20px;">
                  <strong>Instructions:</strong><br>
                  Right-click on the image above and select "Save Image As..." to download the QR code.
                </p>
                <button onclick="window.close()" style="padding:10px 20px; margin-top:10px; background:#007AFF; color:white; border:none; border-radius:5px; cursor:pointer;">
                  Close Window
                </button>
              </body>
            </html>
          `);
          newWindow.document.close();
        }
        // Clean up URL after a delay
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      } else {
        // Standard download for Chrome, Firefox, etc.
        const url = URL.createObjectURL(qrBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ticket-${booking.bookingId}-qr.png`;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Error downloading QR code:', error);
      alert('Error downloading QR code. Please try again or right-click on the QR code image above and select "Save Image As..."');
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex gap-2">
        <button 
          onClick={shareTicketWithQR}
          disabled={isGenerating}
          className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium px-4 py-2 rounded-lg border border-blue-200 hover:bg-blue-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isGenerating ? (
            <>
              <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Preparing...
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.885 3.488"/>
              </svg>
              Share via WhatsApp
            </>
          )}
        </button>
        
        <button 
          onClick={downloadQRCode}
          className="inline-flex items-center gap-2 text-green-600 hover:text-green-700 font-medium px-4 py-2 rounded-lg border border-green-200 hover:bg-green-50 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Download QR
        </button>
      </div>
      
      <p className="text-xs text-gray-500 text-center">
        {isGenerating ? 'Preparing QR code...' : 'Download QR code to attach in WhatsApp'}
      </p>
    </div>
  );
}
