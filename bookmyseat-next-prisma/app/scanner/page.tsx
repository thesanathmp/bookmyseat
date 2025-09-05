'use client';
import React, { useState, useRef, useEffect } from 'react';
import QRScanner from '@/components/QRScanner';

export default function ScannerPage() {
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [scannerLoaded, setScannerLoaded] = useState(false);
  const [scannedBooking, setScannedBooking] = useState<any>(null);
  const scannedRef = useRef(false); // prevent duplicate scans

  // Simple client-side guard: require scannerToken
  useEffect(() => {
    const t = localStorage.getItem('scannerToken');
    if (!t) {
      location.href = '/scanner/login';
      return;
    }
    setScannerLoaded(true);
  }, []);

  async function onScan(text: string) {
    if (scannedRef.current) return; // ignore multiple scans quickly
    scannedRef.current = true;

    try {
      setLoading(true);
      const payload = JSON.parse(text);

      // Fetch full booking details
      const bookingResponse = await fetch(`/api/bookings/${payload.bookingId}`);
      if (bookingResponse.ok) {
        const bookingData = await bookingResponse.json();
        setScannedBooking(bookingData);
      }

      const r = await fetch('/api/scans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: payload.bookingId }),
      });

      if (!r.ok) throw new Error("Server error");

      const j = await r.json();
      setMsg(
        `✅ Recorded ${j.nextType} for ${payload.name} — Seats: ${payload.seats.join(', ')}`
      );
    } catch (e: any) {
      console.error(e);
      setMsg('❌ Invalid QR or server error');
      setScannedBooking(null);
    } finally {
      setLoading(false);
      setTimeout(() => {
        scannedRef.current = false; // allow next scan after short delay
      }, 2000);
    }
  }

  function clearScan() {
    setScannedBooking(null);
    setMsg('');
  }

  if (!scannerLoaded) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading scanner...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-6">
      <div className="max-w-md mx-auto">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="mx-auto h-16 w-16 bg-emerald-600 rounded-2xl flex items-center justify-center mb-4">
            <svg className="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A2 2 0 0020 5.894V5a2 2 0 00-2-2H6a2 2 0 00-2 2v.894a2 2 0 00.447 1.83L9 10m6 0v10m0-10L9 10m6 0l-6-4" />
            </svg>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mb-2">Gate Scanner</h1>
          <p className="text-slate-600 text-sm md:text-base">Scan QR codes to check in/out guests</p>
        </div>

        {/* Scanner Container */}
        <div className="bg-white rounded-2xl shadow-xl p-4 md:p-6 mb-6">
          <div className="text-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Camera Scanner</h3>
            <p className="text-sm text-gray-600">Allow camera access when prompted</p>
          </div>
          <QRScanner onScan={onScan} />
        </div>

        {/* Scanned Booking Details */}
        {scannedBooking && (
          <div className="bg-white rounded-2xl shadow-lg p-4 md:p-6 mb-6">
            <div className="text-center mb-4">
              <div className="mx-auto h-12 w-12 bg-emerald-100 rounded-full flex items-center justify-center mb-3">
                <svg className="h-6 w-6 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-900">Guest Details</h3>
            </div>
            
            <div className="space-y-3 mb-4">
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-sm text-gray-600">Booking ID</p>
                <p className="font-semibold text-gray-900">{scannedBooking.bookingId}</p>
              </div>
              
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-sm text-gray-600">Guest Name</p>
                <p className="font-semibold text-gray-900">{scannedBooking.name}</p>
              </div>
              
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-sm text-gray-600">Phone</p>
                <p className="font-semibold text-gray-900">{scannedBooking.phone}</p>
              </div>
              
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-sm text-gray-600">Seats</p>
                <p className="font-semibold text-gray-900">{Array.isArray(scannedBooking.seats) ? scannedBooking.seats.join(', ') : ''}</p>
              </div>
              
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-sm text-gray-600">Number of Seats</p>
                <p className="font-semibold text-gray-900">{Array.isArray(scannedBooking.seats) ? scannedBooking.seats.length : 0}</p>
              </div>
              
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-sm text-gray-600">Payment Status</p>
                <p className={`font-semibold ${scannedBooking.status === 'PAID' ? 'text-emerald-600' : 'text-orange-600'}`}>
                  {scannedBooking.status || 'UNKNOWN'}
                </p>
              </div>
            </div>
            
            {scannedBooking.status === 'PENDING' && (
              <button
                onClick={async () => {
                  try {
                    const response = await fetch(`/api/bookings/${scannedBooking.bookingId}`, {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ status: 'PAID' })
                    });
                    if (response.ok) {
                      setScannedBooking({...scannedBooking, status: 'PAID'});
                      setMsg('✅ Payment status updated to PAID');
                    }
                  } catch (error) {
                    setMsg('❌ Failed to update payment status');
                  }
                }}
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200 mb-3"
              >
                Mark as Paid
              </button>
            )}
            
            <button
              onClick={clearScan}
              className="w-full bg-gray-500 hover:bg-gray-600 text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200"
            >
              Clear & Scan Next
            </button>
          </div>
        )}

        {/* Status Display */}
        <div className="bg-white rounded-2xl shadow-lg p-4 md:p-6">
          <div className="text-center">
            {loading ? (
              <div className="flex items-center justify-center space-x-3 text-emerald-600">
                <svg className="animate-spin h-6 w-6" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span className="text-lg font-medium">Processing...</span>
              </div>
            ) : msg ? (
              <div className={`text-lg font-medium ${msg.startsWith('✅') ? 'text-emerald-600' : 'text-red-600'}`}>
                {msg}
              </div>
            ) : (
              <div className="text-slate-500 text-base">
                Ready to scan
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
