'use client';

import { useState } from 'react';

interface QRCodeDisplayProps {
  bookingId: string;
  booking: any;
}

export default function QRCodeDisplay({ bookingId, booking }: QRCodeDisplayProps) {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleContextMenu = async (e: React.MouseEvent<HTMLImageElement>) => {
    e.preventDefault();
    setIsDownloading(true);
    
    try {
      const img = e.target as HTMLImageElement;
      const link = document.createElement('a');
      link.href = img.src;
      link.download = `ticket-${bookingId}-qr.png`;
      link.click();
    } catch (error) {
      console.error('Error downloading QR code:', error);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="flex flex-col items-center">
      <div className="p-3 bg-white border rounded-xl shadow-sm">
        <img 
          src={`/api/bookings/${bookingId}/qr`} 
          alt="QR Code for booking entry" 
          className="w-64 h-64 cursor-pointer hover:opacity-90 transition-opacity" 
          title="Right-click to save QR code image"
          onContextMenu={handleContextMenu}
        />
      </div>
      <p className="text-xs text-gray-500 text-center mb-2">
        {isDownloading ? 'Downloading...' : 'Right-click on QR code to save • Use for event entry'}
      </p>
    </div>
  );
}
