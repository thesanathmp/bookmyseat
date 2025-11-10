'use client';
export const dynamic = 'force-dynamic';
import { Suspense } from 'react';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import QRScanner from '../../../components/QRScanner';

function GateKeeperScanContent() {
  const [scanResult, setScanResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [entryStatus, setEntryStatus] = useState<any>(null);
  const [selectedCount, setSelectedCount] = useState(1);
  const [scannerKey, setScannerKey] = useState(0);
  const [scannerActive, setScannerActive] = useState(true);
  const [mode, setMode] = useState<'scanner' | 'manual'>('scanner');
  const [eventName, setEventName] = useState('');
  const [venueName, setVenueName] = useState('');
  const [timeString, setTimeString] = useState('');
  const [auditoriumRows, setAuditoriumRows] = useState<any[]>([]);
  const [seatGroups, setSeatGroups] = useState<any[]>([]);
  const router = useRouter();
  const searchParams = useSearchParams();
  const eventId = searchParams.get('eventId');

  useEffect(() => {
    // Check if user is logged in
    const token = sessionStorage.getItem('gatekeeper_token');
    if (!token) {
      router.push('/gatekeeper/login');
      return;
    }
    if (eventId) {
      fetchEventMeta(String(eventId));
    }
  }, [router, eventId]);

  const normalizeScannedValue = (raw: string): { bookingId: string } => {
    const trimmed = (raw || '').trim();
    // Case 1: JSON blob containing bookingId
    if (trimmed.startsWith('{')) {
      try {
        const obj = JSON.parse(trimmed);
        if (obj && typeof obj.bookingId === 'string') {
          return { bookingId: obj.bookingId };
        }
      } catch {}
    }
    // Case 2: URL like /ticket/BKXXXX or https://.../ticket/BKXXXX
    const ticketMatch = trimmed.match(/\/?ticket\/([A-Z0-9]+)/i);
    if (ticketMatch && ticketMatch[1]) {
      return { bookingId: ticketMatch[1] };
    }
    // Case 3: plain id
    return { bookingId: trimmed.replace(/^"|"$/g, '') };
  };

  const processBookingId = async (id: string) => {
    if (!id.trim()) return;

    setLoading(true);
    setError('');
    setScanResult(null);
    setEntryStatus(null);

    try {
      const { bookingId } = normalizeScannedValue(id);
      const digitsOnly = /^\d+$/.test(bookingId);
      const wasByOrderNumber = digitsOnly;
      const body: any = {
        eventId,
        type: 'STATUS'
      };
      if (digitsOnly) {
        body.bookingNumber = Number(bookingId);
      } else {
        body.bookingId = bookingId;
      }
      const response = await fetch('/api/gatekeeper/scan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionStorage.getItem('gatekeeper_token')}`
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (response.ok) {
        setScanResult(data);
        if (data.entryStatus) {
          setEntryStatus(data.entryStatus);
        }
        // Fetch event meta for header display
        if (eventId) {
          fetchEventMeta(String(eventId));
        }
      } else {
        // Handle specific error cases
        if (response.status === 404) {
          if (wasByOrderNumber) {
            setError('No order number available for this event');
          } else {
            setError('QR Code Mismatch: This ticket does not belong to this event');
          }
        } else if (response.status === 400) {
          // Show server-provided error and any booking details if included
          if (wasByOrderNumber) {
            setError('Error');
          } else {
            setError(data.error || 'Invalid QR Code: Please scan a valid ticket QR code');
          }
          if (data.booking) {
            setScanResult({ booking: data.booking });
            setEntryStatus(null);
            if (eventId) {
              fetchEventMeta(String(eventId));
            }
          }
        } else if (response.status === 409) {
          // Handle fully entered case
          if (data.status === 'FULLY_ENTERED') {
            setError('All guests have already entered');
            setEntryStatus({
              status: 'FULLY_ENTERED',
              totalSeats: data.totalSeats,
              enteredCount: data.enteredCount,
              remainingCount: 0
            });
          } else {
            setError('Ticket Already Scanned: This ticket has already been used for entry');
          }
        } else {
          if (wasByOrderNumber) {
            setError('Error');
          } else {
            setError(data.error || 'Scan failed. Please try again.');
          }
        }
      }
    } catch (error) {
      if (mode === 'manual') {
        setError('Error');
      } else {
        setError('Network error. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const [manualValue, setManualValue] = useState('');
  const handleManualLookup = () => {
    const trimmed = manualValue.trim();
    if (!/^\d+$/.test(trimmed)) {
      setError('Please enter a valid numeric order number');
      return;
    }
    setError('');
    processBookingId(trimmed);
  };

  const fetchEventMeta = async (id: string) => {
    try {
      const base = process.env.NEXT_PUBLIC_BASE_URL || '';
      const eventUrl = base ? `${base}/api/events/${id}` : `/api/events/${id}`;
      const audUrl = base ? `${base}/api/events/${id}/auditorium` : `/api/events/${id}/auditorium`;
      const groupsUrl = base ? `${base}/api/events/${id}/groups` : `/api/events/${id}/groups`;
      const [evRes, audRes] = await Promise.all([
        fetch(eventUrl, { cache: 'no-store' }),
        fetch(audUrl, { cache: 'no-store' })
      ]);
      if (evRes.ok) {
        const ev = await evRes.json();
        setEventName(ev?.name || ev?.title || '');
        const dateStr = ev?.date;
        if (dateStr) {
          const d = new Date(dateStr);
          if (!isNaN(d.getTime())) {
            const month = d.toLocaleString('en-US', { month: 'long' });
            const dayNum = d.getDate();
            const ordinal = (n: number) => {
              const s = ["th","st","nd","rd"], v = n % 100;
              return n + (s[(v-20)%10] || s[v] || s[0]);
            };
            const day = ordinal(dayNum);
            const year = d.getFullYear();
            const weekday = d.toLocaleString('en-US', { weekday: 'long' });
            const hour = d.toLocaleString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
            setTimeString(`${month} ${day}  ${year}, ${weekday} | From ${hour}`);
          } else {
            setTimeString('');
          }
        } else {
          setTimeString('');
        }
      } else {
        setEventName('');
        setTimeString('');
      }
      if (audRes.ok) {
        const aud = await audRes.json();
        setVenueName(aud?.name || '');
        const rows = Array.isArray(aud?.rows) ? aud.rows : [];
        setAuditoriumRows(rows);
      } else {
        setVenueName('');
        setAuditoriumRows([]);
      }
      // Fetch groups separately
      try {
        const gRes = await fetch(groupsUrl, { cache: 'no-store' });
        if (gRes.ok) {
          const gs = await gRes.json();
          setSeatGroups(Array.isArray(gs) ? gs : []);
        } else {
          setSeatGroups([]);
        }
      } catch {
        setSeatGroups([]);
      }
    } catch {
      setEventName('');
      setVenueName('');
      setTimeString('');
      setAuditoriumRows([]);
      setSeatGroups([]);
    }
  };


  const handleQRScan = (value: string) => {
    // Stop scanner immediately after a read; it will only restart on "Scan Next"
    setScannerActive(false);
    processBookingId(value);
  };

  const handleEntryAction = async (action: 'entered' | 'partial') => {
    if (!scanResult) return;

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/gatekeeper/scan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionStorage.getItem('gatekeeper_token')}`
        },
        body: JSON.stringify({
          bookingId: scanResult.booking.bookingId,
          eventId,
          type: 'IN',
          entryCount: action === 'partial' ? selectedCount : (entryStatus ? entryStatus.remainingCount : undefined)
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setScanResult(data);
        if (data.entryStatus) {
          setEntryStatus(data.entryStatus);
        }
      } else {
        if (response.status === 409 && data.status === 'FULLY_ENTERED') {
          setError('All guests have already entered');
          setEntryStatus({
            status: 'FULLY_ENTERED',
            totalSeats: data.totalSeats,
            enteredCount: data.enteredCount,
            remainingCount: 0
          });
        } else {
          setError(data.error || 'Entry failed. Please try again.');
        }
      }
    } catch (error) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <button
                onClick={() => router.push('/gatekeeper/dashboard')}
                className="text-indigo-600 hover:text-indigo-900 mr-4"
              >
                ← Back to Dashboard
              </button>
              <h1 className="text-xl font-semibold text-gray-900">
                Gate Scanner
              </h1>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-2xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="mx-auto h-16 w-16 bg-green-600 rounded-lg flex items-center justify-center mb-4">
              <svg className="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Gate Scanner</h1>
            {eventName && (
                <p className="text-xl font-semibold text-gray-800 ml-4">Event: {eventName}</p>
              )}
            <p className="text-gray-600">Scan QR codes to check in/out guests</p>
          </div>


          {/* Mode Toggle */}
          <div className="bg-white shadow-sm rounded-lg p-2 mb-4 flex items-center justify-center gap-2">
            <button
              onClick={() => { setMode('scanner'); setScannerActive(true); setScannerKey(k => k + 1); }}
              className={`${mode === 'scanner' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700'} px-4 py-2 rounded-md`}
            >
              QR Scan
            </button>
            <button
              onClick={() => { setMode('manual'); setScannerActive(false); }}
              className={`${mode === 'manual' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700'} px-4 py-2 rounded-md`}
            >
              Manual Entry
            </button>
          </div>

          {mode === 'manual' && (
            <div className="bg-white shadow-lg rounded-lg p-6 mb-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4 text-center">Manual Lookup</h2>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={manualValue}
                  onChange={(e) => setManualValue(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter Order Number (e.g., 45)"
                  className="flex-1 border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  onClick={handleManualLookup}
                  disabled={loading || !manualValue.trim()}
                  className="whitespace-nowrap bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-md"
                >
                  Lookup Ticket
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-2">Enter only the numeric order number assigned to the booking.</p>
            </div>
          )}

          {mode === 'scanner' && (
            <div className="bg-white shadow-lg rounded-lg p-6 mb-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4 text-center">Camera Scanner</h2>
              {scannerActive ? (
                <QRScanner key={scannerKey} onScan={handleQRScan} />
              ) : (
                <div className="text-center text-gray-500 py-8">Scanner stopped. Use Scan Next to start again.</div>
              )}
            </div>
          )}

          {/* Error Display */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center mr-3">
                    <span className="text-red-600 text-sm">!</span>
                  </div>
                </div>
                <div>
                  <strong className="block">
                    {mode === 'manual' ? 'Error' : (
                      error.includes('QR Code Mismatch') ? 'QR Code Mismatch' : 
                      error.includes('Invalid QR Code') ? 'Invalid QR Code' :
                      error.includes('Already Scanned') ? 'Ticket Already Used' : 'Scan Failed'
                    )}
                  </strong>
                  <p className="text-sm">{error}</p>
                </div>
              </div>
            </div>
          )}

          {/* Booking Details Display */}
          {scanResult && (
            <div className="bg-white shadow-lg rounded-lg p-6 mb-6">
              <div className="flex items-center mb-4">
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-3">
                  <span className="text-green-600 text-sm">✓</span>
                </div>
                <h2 className="text-xl font-semibold text-gray-900">Ticket Details</h2>
              </div>
              
              <div className="space-y-4">
                {/* Event / Venue / Time */}
                {(eventName || venueName || timeString) && (
                  <div className="mb-2">
                    {eventName && (
                      <p className="text-lg font-semibold text-slate-800">Event: <span className="font-semibold text-slate-800">{eventName}</span></p>
                    )}
                    {venueName && (
                      <p className="font-semibold text-base text-slate-800 mt-1">Venue: <span className="font-medium text-slate-700 ">{venueName}</span></p>
                    )}
                    {timeString && (
                      <p className="text-slate-700 text-base font-semibold mt-1">Time: <span className="font-medium ">{timeString}</span></p>
                    )}
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Row 1 */}
                  <div>
                    <label className="block text-sm font-medium text-gray-500 mb-1">Booking ID</label>
                    <p className="text-lg text-gray-900 font-mono">{scanResult.booking.bookingId}</p>
                  </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Ticket Order Number</label>
                  <p className="text-lg text-gray-900">{scanResult.booking.bookingNumber ?? '—'}</p>
                </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-500 mb-1">Customer Name</label>
                    <p className="text-lg text-gray-900">{scanResult.booking.name}</p>
                  </div>

                  {/* Row 2 */}
                  <div>
                    <label className="block text-sm font-medium text-gray-500 mb-1">Phone Number</label>
                    <p className="text-lg text-gray-900">{scanResult.booking.phone}</p>
                  </div>


                  {/* Row 3 */}
                  <div className="md:col-span-1">
                    <label className="block text-sm font-medium text-gray-500 mb-1">Seats</label>
                    <p className="text-lg text-gray-900 break-words">{scanResult.booking.seats.join(', ')}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-500 mb-1">Seat Category</label>
                    <p className="text-lg text-gray-900">
                      {(() => {
                        const rows = auditoriumRows || [];
                        const groups = seatGroups || [];
                        const categories = new Set<string>();
                        (scanResult.booking.seats || []).forEach((seat: string) => {
                          const grp = groups.find((g: any) => Array.isArray(g?.seats) && g.seats.includes(seat));
                          if (grp && typeof grp.name === 'string' && grp.name) {
                            categories.add(grp.name);
                            return;
                          }
                          const rowLabel = typeof seat === 'string' ? seat.charAt(0) : '';
                          const row = rows.find((r: any) => r && r.label === rowLabel);
                          if (row && typeof row.category === 'string' && row.category) {
                            categories.add(row.category);
                          }
                        });
                        return Array.from(categories).join(', ') || 'Standard';
                      })()}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-500 mb-1">Number of Seats</label>
                    <p className="text-lg text-gray-900">{scanResult.booking.seats?.length ?? 0}</p>
                  </div>

                  {/* Row 4 */}
                  {scanResult.booking.showAmount === true && (
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">Total Amount</label>
                      <p className="text-lg text-gray-900">₹{Number(scanResult.booking.total || 0).toFixed(0)}</p>
                    </div>
                  )}
                  {scanResult.booking.showUnPaidStatus && scanResult.booking.remaining > 0 && (
                    <div>
                      <label className="block text-sm font-semibold text-red-600 mb-1">Remaining Amount</label>
                      <p className="text-lg font-semibold text-red-700">₹{Number(scanResult.booking.remaining || 0).toFixed(0)}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Removed Payment Status notice for pending bookings */}

          {/* Entry Action Buttons */}
          {scanResult && entryStatus && (
            <div className="bg-white shadow-lg rounded-lg p-6 mb-6">
              <div className="space-y-4">
                {/* Entry Status Info */}
                {entryStatus && (
                  <div className="text-center">
                    <p className="text-sm text-gray-600 mb-2">Entry Status</p>
                    {(() => {
                      const total = Number(entryStatus?.totalSeats || 0);
                      const entered = Number(entryStatus?.enteredCount || 0);
                      const remaining = Number(entryStatus?.remainingCount || Math.max(total - entered, 0));
                      const status = String(entryStatus?.status || '').toUpperCase();
                      let message = '';
                      let colorClass = 'text-gray-800';
                      if (status === 'ENTRY_CLOSED' || status === 'CLOSED') {
                        message = '🚫 Entry Closed';
                        colorClass = 'text-red-600';
                      } else if (status === 'FULLY_ENTERED' || (total > 0 && remaining === 0)) {
                        message = '❌ Entry Denied – All Seats Already Entered';
                        colorClass = 'text-red-600';
                      } else if (remaining === total) {
                        message = `✅ Entry Allowed – ${total} ${total === 1 ? 'Seat' : 'Seats'}`;
                        colorClass = 'text-green-600';
                      } else {
                        message = `⚠ Entry Allowed – Remaining Seats: ${remaining}/${total}`;
                        colorClass = 'text-amber-600';
                      }
                      return <p className={`text-lg font-semibold ${colorClass}`}>{message}</p>;
                    })()}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="space-y-3">
                  {/* Scan Next Button */}
                  <button
                    onClick={() => { setScanResult(null); setEntryStatus(null); setError(''); setSelectedCount(1); setScannerActive(true); setScannerKey(k => k + 1); }}
                    disabled={loading}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-6 py-4 rounded-lg text-lg font-medium transition-colors"
                  >
                    Scan Next
                  </button>

                  {/* Admit All Seats Button (hidden when fully entered) */}
                  {entryStatus.status !== 'FULLY_ENTERED' && (
                    <button
                      onClick={() => handleEntryAction('entered')}
                      disabled={loading || (entryStatus?.remainingCount ?? 0) === 0}
                      className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white px-6 py-4 rounded-lg text-lg font-medium transition-colors"
                    >
                      {loading ? 'Processing...' : 'Admit All Seats'}
                    </button>
                  )}

                  {/* Partial Entry Button */}
                  {entryStatus.status !== 'FULLY_ENTERED' && (entryStatus?.remainingCount ?? 0) > 1 && (
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <label className="text-sm font-medium text-gray-700">Seats to Admit:</label>
                        <select
                          value={selectedCount}
                          onChange={(e) => setSelectedCount(parseInt(e.target.value))}
                          className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                        >
                          {Array.from({ length: entryStatus.remainingCount }, (_, i) => i + 1).map(num => (
                            <option key={num} value={num}>{num}</option>
                          ))}
                        </select>
                      </div>
                      <button
                        onClick={() => handleEntryAction('partial')}
                        disabled={loading}
                        className="w-full bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-400 text-white px-6 py-4 rounded-lg text-lg font-medium transition-colors"
                      >
                        {loading ? 'Processing...' : 'Admit Selected Seats'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Instructions */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="text-sm font-medium text-blue-800 mb-2">Instructions</h3>
            <ul className="text-sm text-blue-700 space-y-1">
              {mode === 'scanner' ? (
                <>
                  <li>• Position QR code within the camera frame to scan</li>
                  <li>• Allow camera access when prompted</li>
                </>
              ) : (
                <>
                  <li>• Enter the numeric Order Number only</li>
                </>
              )}
              <li>• Only tickets for this event will be accepted</li>
              <li>• Use "Entered" button when all guests are present</li>
              <li>• Use "Partial Entered" with number selector for partial groups</li>
              <li>• Select how many people are entering now from the dropdown</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function GateKeeperScan() {
  return (
    <Suspense>
      <GateKeeperScanContent />
    </Suspense>
  );
}
