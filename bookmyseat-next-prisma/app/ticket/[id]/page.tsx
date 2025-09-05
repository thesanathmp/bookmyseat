
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

async function getBooking(id:string){
  const base = process.env.NEXT_PUBLIC_BASE_URL || '';
  const url = base ? `${base}/api/bookings/${id}` : `/api/bookings/${id}`;
  const r = await fetch(url, { cache: 'no-store' });
  if(!r.ok) return null;
  return r.json();
}

async function getEventName(eventId: string) {
  const base = process.env.NEXT_PUBLIC_BASE_URL || '';
  const url = base ? `${base}/api/events/${eventId}` : `/api/events/${eventId}`;
  try {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) return '';
    const ev = await r.json();
    return ev?.name || ev?.title || '';
  } catch { return ''; }
}

async function getAuditoriumName(eventId: string) {
  if (!eventId) return '';
  const base = process.env.NEXT_PUBLIC_BASE_URL || '';
  const url = base ? `${base}/api/events/${eventId}/auditorium` : `/api/events/${eventId}/auditorium`;
  try {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) return '';
    const aud = await r.json();
    return aud?.name || '';
  } catch { return ''; }
}

function ordinal(n: number) {
  const s = ["th","st","nd","rd"], v = n % 100;
  return n + (s[(v-20)%10] || s[v] || s[0]);
}

async function getEventTimeString(eventId: string) {
  if (!eventId) return '';
  const base = process.env.NEXT_PUBLIC_BASE_URL || '';
  const url = base ? `${base}/api/events/${eventId}` : `/api/events/${eventId}`;
  try {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) return '';
    const ev = await r.json();
    const dateStr = ev?.date;
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    const month = d.toLocaleString('en-US', { month: 'long' });
    const day = ordinal(d.getDate());
    const year = d.getFullYear();
    const weekday = d.toLocaleString('en-US', { weekday: 'long' });
    const hour = d.toLocaleString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    return `${month} ${day}  ${year}, ${weekday} | From ${hour}`;
  } catch { return ''; }
}

export default async function Ticket({ params }: any) {
  const booking = await getBooking(params.id);
  if(!booking) return notFound();
  const resolvedEventName = booking.eventName || (booking.eventId ? await getEventName(booking.eventId) : '');
  const venueName = booking.eventId ? await getAuditoriumName(booking.eventId) : '';
  const timeString = booking.eventId ? await getEventTimeString(booking.eventId) : '';
  return (
    <div className="max-w-xl mx-auto">
      <div className="bg-white rounded-2xl shadow-lg ring-1 ring-black/5 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-slate-800 to-slate-700 text-white flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-white/70">Booking ID</p>
            <h3 className="text-2xl font-semibold">#{booking.bookingId}</h3>
          </div>
          <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium shadow-sm ${booking.status === 'PAID' ? 'bg-emerald-500/20 text-emerald-100 ring-1 ring-emerald-300/40' : 'bg-amber-500/20 text-amber-100 ring-1 ring-amber-300/40'}`}>
            <span className={`h-2 w-2 rounded-full ${booking.status === 'PAID' ? 'bg-emerald-300' : 'bg-amber-300'}`}></span>
            {booking.status || 'UNKNOWN'}
          </span>
        </div>

        {/* Body */}
        <div className="px-6 py-5">
          {/* Event / Venue / Time */}
          <div className="mb-4">
            {resolvedEventName && (
              <p className="text-xl font-semibold text-slate-800">Event: <span className="font-semibold text-red-600">{resolvedEventName}</span></p>
            )}
            {venueName && (
              <p className='font-semibold text-lg text-slate-800 mt-1'>Venue: <span className="font-medium text-slate-700 ">{venueName}</span></p>
            )}
            {timeString && (
              <p className="text-slate-700 text-lg font-semibold mt-1">Time: <span className="font-medium ">{timeString}</span></p>
            )}
          </div>

          {/* Info grid */}
          <div className="grid grid-cols-2 gap-3 mb-5">
            <div className="bg-slate-50 rounded-lg p-3">
              <p className="text-xs text-slate-500">Name</p>
              <p className="font-medium text-slate-800">{booking.name}</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-3">
              <p className="text-xs text-slate-500">Seats</p>
              <p className="font-medium text-slate-800">{Array.isArray(booking.seats) ? booking.seats.join(', ') : ''}</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-3">
              <p className="text-xs text-slate-500">Number of seats</p>
              <p className="font-medium text-slate-800">{Array.isArray(booking.seats) ? booking.seats.length : 0}</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-3">
              <p className="text-xs text-slate-500">Amount</p>
              <p className="font-semibold text-slate-900">₹{Number(booking.total || 0)}</p>
              {booking?.status === 'PENDING' && typeof booking?.remaining === 'number' && (
                <p className="text-sm text-amber-700 mt-1">Remaining: ₹{booking.remaining}</p>
              )}
            </div>
          </div>

          {/* QR */}
          <div className="flex flex-col items-center">
            <div className="p-3 bg-white border rounded-xl shadow-sm">
              <img src={`${process.env.NEXT_PUBLIC_BASE_URL ? process.env.NEXT_PUBLIC_BASE_URL : ''}/api/bookings/${booking.bookingId}/qr`} alt="qr" className="w-64 h-64" />
            </div>
            <a className="mt-4 inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium" href={`https://wa.me/?text=${encodeURIComponent(`Your ticket ${booking.bookingId}: ${(process.env.NEXT_PUBLIC_BASE_URL || '')}/ticket/${booking.bookingId}`)}`} target="_blank">
              Share via WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
