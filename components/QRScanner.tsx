'use client';
import React, { useState, useEffect } from 'react';
import QrScanner from 'react-qr-scanner';

export default function QRScanner({ onScan }: { onScan: (value: string) => void }) {
  const [error, setError] = useState<string>('');
  const [isSupported, setIsSupported] = useState<boolean | null>(null);

  useEffect(() => {
    try {
      const isHttps = typeof window !== 'undefined' && (window.isSecureContext || location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1');
      const hasMediaDevices = typeof navigator !== 'undefined' && !!navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function';
      if (!isHttps) {
        setIsSupported(false);
        setError('Camera requires a secure origin (HTTPS). Please open this page over HTTPS.');
        return;
      }
      if (!hasMediaDevices) {
        setIsSupported(false);
        setError('Camera access not supported on this device/browser.');
        return;
      }
      setIsSupported(true);
    } catch {
      setIsSupported(false);
      setError('Camera access not supported in this context.');
    }
  }, []);

  const handleError = (err: any) => {
    console.error('QR Scanner Error:', err);
    if (err.name === 'NotAllowedError') {
      setError('Camera access denied. Please allow camera permissions.');
    } else if (err.name === 'NotFoundError') {
      setError('No camera found on this device.');
    } else {
      setError('Camera error: ' + err.message);
    }
  };

  const handleScan = (data: any) => {
    if (data && data.text) {
      setError(''); // Clear any previous errors
      onScan(data.text);
    }
  };

  if (isSupported === false) {
    return (
      <div className="text-center py-12">
        <div className="mx-auto h-16 w-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
          <svg className="h-8 w-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Camera Not Supported</h3>
        <p className="text-gray-600 text-sm">{error}</p>
        <div className="mt-3 text-xs text-gray-500">
          <p>- Ensure you are using HTTPS (not HTTP) on non-localhost URLs.</p>
          <p>- Try a modern browser (Chrome, Safari, Firefox) and allow camera permissions.</p>
        </div>
      </div>
    );
  }

  if (isSupported === null) {
    return (
      <div className="text-center py-12 text-gray-600">Checking camera support…</div>
    );
  }

  return (
    <div className="w-full">
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center space-x-2">
            <svg className="h-5 w-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-red-700 text-sm">{error}</span>
          </div>
        </div>
      )}
      
      <div className="relative aspect-square max-w-lg mx-auto">
        <QrScanner
          delay={300}
          onError={handleError}
          onScan={handleScan}
          style={{ 
            width: "100%", 
            height: "100%",
            objectFit: "cover"
          }}
          constraints={{
            video: {
              facingMode: 'environment', // Use back camera on mobile
              width: { ideal: 1280 },
              height: { ideal: 1280 }
            }
          }}
        />
        
        {/* Scanner overlay */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="border-2 border-emerald-500 rounded-lg m-4">
            <div className="absolute top-0 left-0 w-8 h-8 border-l-2 border-t-2 border-emerald-500"></div>
            <div className="absolute top-0 right-0 w-8 h-8 border-r-2 border-t-2 border-emerald-500"></div>
            <div className="absolute bottom-0 left-0 w-8 h-8 border-l-2 border-b-2 border-emerald-500"></div>
            <div className="absolute bottom-0 right-0 w-8 h-8 border-r-2 border-b-2 border-emerald-500"></div>
          </div>
        </div>
      </div>
      
      <div className="mt-4 text-center">
        <p className="text-sm text-gray-600">
          Position the QR code within the frame to scan
        </p>
      </div>
    </div>
  );
}
