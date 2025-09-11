'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';

interface GateKeeperData {
  gateKeeper: {
    id: string;
    username: string;
    eventId: string;
    orgId: string;
  };
  event: {
    id: string;
    name: string;
    date: string;
    auditoriumId: string;
  };
}

interface BookingStats {
  totalBookings: number;
  totalSeats: number;
  totalRevenue: number;
  paidBookings: number;
  pendingBookings: number;
}

export default function GateKeeperDashboard() {
  const [gateKeeperData, setGateKeeperData] = useState<GateKeeperData | null>(null);
  const [showScans, setShowScans] = useState(false);
  const [scans, setScans] = useState<any[]>([]);
  const [bookingStats, setBookingStats] = useState<BookingStats | null>(null);
  const [scanEvents, setScanEvents] = useState<any[]>([]);
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Check if user is logged in
    const token = localStorage.getItem('gatekeeper_token');
    const data = localStorage.getItem('gatekeeper_data');

    if (!token || !data) {
      router.push('/gatekeeper/login');
      return;
    }

    try {
      const parsedData = JSON.parse(data);
      setGateKeeperData(parsedData);
      // We are not showing stats anymore; stop loading here
      setLoading(false);
      // Optionally fetch stats if needed in future
      // fetchBookingStats(parsedData.event.id);
    } catch (error) {
      
      router.push('/gatekeeper/login');
      setLoading(false);
    }
  }, [router]);

  // Ensure portals only render on client after mount
  useEffect(() => {
    setMounted(true);
  }, []);

  const fetchBookingStats = async (eventId: string) => {
    try {
      const response = await fetch(`/api/events/${eventId}/stats`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('gatekeeper_token')}`
        }
      });

      if (response.ok) {
        const stats = await response.json();
        setBookingStats(stats);
      }
    } catch (error) {
      
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('gatekeeper_token');
    localStorage.removeItem('gatekeeper_data');
    router.push('/gatekeeper/login');
  };

  const fetchScans = async () => {
    if (!gateKeeperData?.event?.id) return;
    try {
      const res = await fetch(`/api/events/${gateKeeperData.event.id}/scans`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('gatekeeper_token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        setScans(data.scans || []);
        setScanEvents(data.events || []);
      }
    } catch (e) {
      
    }
  };

  const exportScannedBookingsExcel = () => {
    // Build CSV (UTF-8 with BOM) for broad compatibility (macOS Numbers/Excel, Windows Excel)
    const headers = ['Booking ID','Name','Phone','Seats','Entered','Remaining','Status','Last Scan'];
    const escapeCsv = (v: any) => {
      const s = (v ?? '').toString();
      if (s.includes('"') || s.includes(',') || s.includes('\n')) {
        return '"' + s.replace(/"/g, '""') + '"';
      }
      return s;
    };
    const rows = scans.map((s:any) => [
      s.bookingId || '',
      s.name || '',
      s.phone || '',
      Array.isArray(s.seats) ? s.seats.join(' ') : '',
      s.enteredCount ?? '',
      s.remainingCount ?? '',
      s.status || '',
      s.lastScanAt ? new Date(s.lastScanAt).toLocaleString() : ''
    ]);
    const csv = [headers].concat(rows).map(r => r.map(escapeCsv).join(',')).join('\r\n');
    const bom = '\uFEFF';
    const blob = new Blob([bom + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'scanned-bookings.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  if (!gateKeeperData) {
    return null;
  }

  const eventDate = new Date(gateKeeperData.event.date);

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold text-gray-900">
                Gate Keeper Dashboard
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-700">
                Welcome, {gateKeeperData.gateKeeper.username}
              </span>
              <button
                onClick={handleLogout}
                className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-md text-sm font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Event Information */}
          <div className="bg-white overflow-hidden shadow rounded-lg mb-6">
            <div className="px-4 py-5 sm:p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Event Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <dt className="text-sm font-medium  text-gray-500">Event Name</dt>
                  <dd className="mt-1 text-lg font-semibold text-gray-900">{gateKeeperData.event.name}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Event Date</dt>
                  <dd className="mt-1 text-lg font-semibold text-gray-900">
                    {eventDate.toLocaleDateString()} at {eventDate.toLocaleTimeString()}
                  </dd>
                </div>
              </div>
            </div>
          </div>

          {/* Booking Statistics removed as requested */}

          {/* Scan Tickets Button */}
          <div className="bg-white overflow-hidden shadow rounded-lg mt-6">
            <div className="px-4 py-5 sm:p-6 text-center flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                onClick={() => router.push(`/gatekeeper/scan?eventId=${gateKeeperData.event.id}`)}
                className="bg-green-600 hover:bg-green-700 text-white px-8 py-4 rounded-lg text-lg font-medium shadow-lg hover:shadow-xl transition-all duration-200"
              >
                Scan Tickets
              </button>
              <button
                onClick={() => { setShowScans(true); fetchScans(); }}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-lg text-lg font-medium shadow-lg hover:shadow-xl transition-all duration-200"
              >
                View Scanned IDs
              </button>
            </div>
          </div>

          {/* Scanned IDs Modal */}
          {showScans && mounted && createPortal(
            <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={()=>setShowScans(false)}>
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl p-6 max-h-[85vh] overflow-y-auto" onClick={(e)=>e.stopPropagation()}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">Scanned Bookings{gateKeeperData?.event?.name ? ` for ${gateKeeperData.event.name}` : ''}</h3>
                  <div className="flex gap-2">
                    <button className="px-3 py-1 border rounded bg-green-600 text-white hover:bg-green-700" onClick={exportScannedBookingsExcel}>Download Excel</button>
                    <button className="px-3 py-1 border rounded" onClick={()=>setShowScans(false)}>Close</button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead className="text-left text-slate-600">
                      <tr>
                        <th className="py-2 pr-4">Booking ID</th>
                        <th className="py-2 pr-4">Name</th>
                        <th className="py-2 pr-4">Phone</th>
                        <th className="py-2 pr-4">Seats</th>
                        <th className="py-2 pr-4">Entered</th>
                        <th className="py-2 pr-4">Remaining</th>
                        <th className="py-2 pr-4">Status</th>
                        <th className="py-2 pr-4">Last Scan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {scans.map((s:any)=> (
                        <tr key={s.bookingId} className="border-t">
                          <td className="py-2 pr-4">{s.bookingId}</td>
                          <td className="py-2 pr-4">{s.name}</td>
                          <td className="py-2 pr-4">{s.phone}</td>
                          <td className="py-2 pr-4">{(s.seats||[]).join(', ')}</td>
                          <td className="py-2 pr-4">{s.enteredCount}</td>
                          <td className="py-2 pr-4">{s.remainingCount}</td>
                          <td className="py-2 pr-4">{s.status}</td>
                          <td className="py-2 pr-4">{s.lastScanAt ? new Date(s.lastScanAt).toLocaleString() : '-'}</td>
                        </tr>
                      ))}
                      {scans.length===0 && (
                        <tr>
                          <td className="py-6 text-center text-slate-500" colSpan={8}>No scans yet.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Detailed scan events timeline */}
                <h4 className="mt-6 mb-2 font-semibold">Scan Events Timeline</h4>
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead className="text-left text-slate-600">
                      <tr>
                        <th className="py-2 pr-4">Time</th>
                        <th className="py-2 pr-4">Booking ID</th>
                        <th className="py-2 pr-4">Name</th>
                        <th className="py-2 pr-4">Entered So Far</th>
                        <th className="py-2 pr-4">Remaining After</th>
                        <th className="py-2 pr-4">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {scanEvents.map((e:any, idx:number)=> (
                        <tr key={e.scanId || idx} className="border-t">
                          <td className="py-2 pr-4">{e.scannedAt ? new Date(e.scannedAt).toLocaleString() : '-'}</td>
                          <td className="py-2 pr-4">{e.bookingId}</td>
                          <td className="py-2 pr-4">{e.name}</td>
                          <td className="py-2 pr-4">{e.enteredSoFar}</td>
                          <td className="py-2 pr-4">{e.remainingAfter}</td>
                          <td className="py-2 pr-4">{e.status}</td>
                        </tr>
                      ))}
                      {scanEvents.length===0 && (
                        <tr>
                          <td className="py-6 text-center text-slate-500" colSpan={6}>No scan events yet.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>, document.body)
          }
        </div>
      </div>
    </div>
  );
}