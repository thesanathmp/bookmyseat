
import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import fs from 'fs/promises';
import path from 'path';
import { Suspense } from 'react';
import WhatsAppShareButton from '@/components/WhatsAppShareButton';
import QRCodeDisplay from '@/components/QRCodeDisplay';

export const dynamic = 'force-dynamic';

function buildAbsoluteUrl(path: string) {
  const h = headers();
  const host = h.get('x-forwarded-host') || h.get('host') || '';
  const protocol = h.get('x-forwarded-proto') || 'http';
  return `${protocol}://${host}${path.startsWith('/') ? path : `/${path}`}`;
}

async function getBooking(id:string){
  const r = await fetch(buildAbsoluteUrl(`/api/bookings/${id}`), { cache: 'no-store' });
  if(!r.ok) return null;
  return r.json();
}

async function getEventName(eventId: string) {
  const url = buildAbsoluteUrl(`/api/events/${eventId}`);
  try {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) return '';
    const ev = await r.json();
    return ev?.name || ev?.title || '';
  } catch { return ''; }
}

async function getVenueFromEvent(eventId: string) {
  if (!eventId) return '';
  const url = buildAbsoluteUrl(`/api/events/${eventId}`);
  try {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) return '';
    const ev = await r.json();
    return ev?.venue || ev?.location || ev?.place || ev?.auditoriumName || '';
  } catch { return ''; }
}

async function getAuditoriumName(eventId: string) {
  if (!eventId) return '';
  const url = buildAbsoluteUrl(`/api/events/${eventId}/auditorium`);
  try {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) {
      return '';
    }
    const aud = await r.json();
    return aud?.name || '';
  } catch {
    return '';
  }
}

// Fallback function to get venue name from event name if auditorium data is not available
function getVenueFromEventName(eventName: string): string {
  if (!eventName) return '';
  
  // Common venue patterns in event names
  const venuePatterns = [
    { pattern: /ರವೀಂದ್ರ ಕಲಾಕ್ಷೇತ್ರ/i, venue: 'ರವೀಂದ್ರ ಕಲಾಕ್ಷೇತ್ರ, ಬೆಂಗಳೂರು' },
    { pattern: /ravindra kalashethra/i, venue: 'ರವೀಂದ್ರ ಕಲಾಕ್ಷೇತ್ರ, ಬೆಂಗಳೂರು' },
    { pattern: /kalashethra/i, venue: 'ರವೀಂದ್ರ ಕಲಾಕ್ಷೇತ್ರ, ಬೆಂಗಳೂರು' },
    // Add more patterns as needed
  ];
  
  for (const { pattern, venue } of venuePatterns) {
    if (pattern.test(eventName)) {
      return venue;
    }
  }
  
  return '';
}

// Fallback function to get time string from event name if date data is not available
function getTimeFromEventName(eventName: string): string {
  if (!eventName) return '';
  
  // Common time patterns in event names or known event times
  const timePatterns = [
    { pattern: /ravindra kalashethra/i, time: 'September 13th 2025, Saturday | From 9:00 PM' },
    { pattern: /ರವೀಂದ್ರ ಕಲಾಕ್ಷೇತ್ರ/i, time: 'September 13th 2025, Saturday | From 9:00 PM' },
    // Add more patterns as needed
  ];
  
  for (const { pattern, time } of timePatterns) {
    if (pattern.test(eventName)) {
      return time;
    }
  }
  
  return '';
}

async function getAuditoriumData(eventId: string) {
  if (!eventId) return null;
  const url = buildAbsoluteUrl(`/api/events/${eventId}/auditorium`);
  try {
    const r = await fetch(url, { cache: 'no-store' });
    if (r.ok) {
    const aud = await r.json();
      if (aud && aud.rows) return aud;
    }
  } catch {}

  // Fallback: if event is not linked to an auditorium, and there is only one auditorium,
  // use it so that seat categories can still be derived.
  try {
    const ra = await fetch(buildAbsoluteUrl(`/api/auditoriums`), { cache: 'no-store' });
    if (!ra.ok) return null;
    const list = await ra.json();
    if (Array.isArray(list) && list.length === 1) {
      const only = list[0];
      return {
        id: only._id || only.id,
        name: only.name,
        layoutType: only.layoutType,
        curved: only.curved,
        rows: only.rows,
        headerAlignments: only.headerAlignments || [],
      } as any;
    }
  } catch {}
  return null;
}

async function getAuditoriumDataForSeats(eventId: string, seats: string[] | undefined | null) {
  // Try event-linked auditorium first
  const linked = await getAuditoriumData(eventId);
  if (linked && linked.rows) return linked;

  // Fallback across all auditoriums: try to pick one that matches seat row
  let list: any[] | null = null;
  try {
    const ra = await fetch(buildAbsoluteUrl(`/api/auditoriums`), { cache: 'no-store' });
    if (ra.ok) {
      const json = await ra.json();
      list = Array.isArray(json) ? json : [];
    }
  } catch {}
  try {
    if (!Array.isArray(list) || list.length === 0) throw new Error('no auditoriums from API');
    if (list.length === 1) {
      const only = list[0];
      return {
        id: only._id || only.id,
        name: only.name,
        layoutType: only.layoutType,
        curved: only.curved,
        rows: only.rows,
        headerAlignments: only.headerAlignments || [],
      } as any;
    }

    const firstSeat: string | undefined = Array.isArray(seats) && seats.length ? String(seats[0]) : undefined;
    const rowLetter = firstSeat ? firstSeat.trim().toUpperCase().charAt(0) : '';
    if (rowLetter) {
      for (const a of list) {
        const rows = Array.isArray(a?.rows) ? a.rows : [];
        const match = rows.find((r: any) => String(r?.label || '').trim().toUpperCase().startsWith(rowLetter));
        if (match) {
          return {
            id: a._id || a.id,
            name: a.name,
            layoutType: a.layoutType,
            curved: a.curved,
            rows: a.rows,
            headerAlignments: a.headerAlignments || [],
          } as any;
        }
      }
    }
    // As a last resort, return the first auditorium
    const a = list[0];
    return {
      id: a._id || a.id,
      name: a.name,
      layoutType: a.layoutType,
      curved: a.curved,
      rows: a.rows,
      headerAlignments: a.headerAlignments || [],
    } as any;
  } catch {}
  // Final fallback: attempt to read local seed JSON (bookmyseat.Auditorium.json)
  try {
    const candidates = [
      path.join(process.cwd(), 'bookmyseat.Auditorium.json'),
      path.resolve('bookmyseat.Auditorium.json'),
      path.join(process.cwd(), '..', 'bookmyseat.Auditorium.json'),
      path.join(__dirname || '.', 'bookmyseat.Auditorium.json')
    ];
    let buf: string | null = null;
    let usedPath: string | null = null;
    for (const pth of candidates) {
      try {
        buf = await fs.readFile(pth, 'utf-8');
        usedPath = pth;
        break;
      } catch {}
    }
    if (!buf) throw new Error('seed json not found');
    const parsed = JSON.parse(buf);
    const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.auditoriums) ? parsed.auditoriums : []);
    if (Array.isArray(arr) && arr.length > 0) {
      const a = arr[0];
      if (a && Array.isArray(a.rows) && a.rows.length) {
        
        return {
          id: a._id || a.id,
          name: a.name,
          layoutType: a.layoutType,
          curved: a.curved,
          rows: a.rows,
          headerAlignments: a.headerAlignments || [],
        } as any;
      }
    }
  } catch {}
  return null;
}

// Fetch seat groups and build a map of seatId -> group/category name
function normalizeSeatKey(seatId: string): string {
  // Uppercase and strip non-alphanumerics so N-11, N 11, N_11 → N11
  return String(seatId || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

async function getSeatGroupMap(eventId: string): Promise<Record<string, string>> {
  if (!eventId) return {};
  const url = buildAbsoluteUrl(`/api/events/${eventId}/groups`);
  try {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) return {};
    const groups = await r.json();
    const map: Record<string, string> = {};
    if (Array.isArray(groups)) {
      for (const g of groups) {
        const name = g?.name || '';
        const seats: string[] = Array.isArray(g?.seats) ? g.seats : [];
        for (const s of seats) {
          if (s) {
            const k1 = String(s).trim().toUpperCase();
            const k2 = normalizeSeatKey(s);
            map[k1] = name;
            map[k2] = name;
          }
        }
      }
    }
    return map;
  } catch { return {}; }
}

function deriveCategoryFromRow(row: any): { category: string; price?: number } {
  if (!row || typeof row !== 'object') return { category: 'Standard' };
  const category =
    row.category ||
    row.categoryName ||
    row.categoryLabel ||
    row.groupName ||
    row.group ||
    row.priceCategory ||
    row.type ||
    row.name ||
    (typeof row.price === 'number' && row.price > 0 ? `₹${row.price}` : 'Standard');
  return { category, price: row.price };
}

function heuristicCategoryFromRowLetter(letter: string): string | null {
  const L = String(letter || '').toUpperCase();
  if (!L) return null;
  // Heuristic based on local auditorium seed
  if ('ABCDEFGH'.includes(L)) return 'ಗೌರವ ಪ್ರವೇಶ';
  if ('IJ'.includes(L)) return 'Book My Show';
  if ('KLMNOP'.includes(L)) return 'Gold Class';
  return null;
}

function getSeatPriceCategory(seat: string, auditoriumData: any) {
  if (!auditoriumData?.rows) {
    // Last-resort heuristic when no auditorium available
    const rowLetter = String(seat || '').trim().toUpperCase().charAt(0);
    const h = heuristicCategoryFromRowLetter(rowLetter);
    if (h) return { category: h } as any;
    return null;
  }

  // Extract row label from a seat string.
  // Handles formats like: "A10", "A-10", "S1-A10", "Balcony-A10"
  const extractRowLabel = (seatId: string): string => {
    let part = seatId;
    if (part.includes('-')) {
      const segments = part.split('-');
      part = segments[segments.length - 1]; // take last segment after last dash
    }
    part = part.trim();
    return part.charAt(0).toUpperCase();
  };

  const labelOfRow = (row: any): string => {
    const raw = String(row?.label || '').trim().toUpperCase();
    if (!raw) return '';
    // Prefer the first alphabetical letter present in the label
    const m = raw.match(/[A-Z]/);
    return m ? m[0] : raw.charAt(0);
  };

  const findRowByLabel = (label: string): any | null => {
    // Try flat rows first
    const direct = auditoriumData.rows.find((row: any) => labelOfRow(row) === label);
    if (direct) return direct;
    // If rows are grouped by sections, search within sections
    for (const item of auditoriumData.rows) {
      const sections = item?.sections;
      if (Array.isArray(sections)) {
        for (const section of sections) {
          // If section carries category and contains rows, inherit when row has none
          const sectionCategory = section?.category || section?.categoryName || section?.groupName || section?.group || section?.priceCategory || section?.type || section?.name;
          const sectionRows = section?.rows;
          if (Array.isArray(sectionRows)) {
            const found = sectionRows.find((row: any) => labelOfRow(row) === label);
            if (found && sectionCategory && !found.category) {
              found.category = sectionCategory;
            }
            if (found) return found;
          }
        }
      }
    }
    return null;
  };

  const rowLabel = extractRowLabel(seat);
  const rowData = findRowByLabel(rowLabel);

  if (rowData) {
    return deriveCategoryFromRow(rowData);
  }

  return null;
}

function formatSeatsByCategory(seats: string[], auditoriumData: any) {
  if (!Array.isArray(seats) || !auditoriumData) {
    return seats.join(', ');
  }

  // Group seats by category
  const categoryGroups: { [key: string]: string[] } = {};

  seats.forEach(seat => {
    const seatInfo = getSeatPriceCategory(seat, auditoriumData);
    const category = seatInfo?.category || 'Standard';

    if (!categoryGroups[category]) {
      categoryGroups[category] = [];
    }
    categoryGroups[category].push(seat);
  });

  // If all seats fell into the same default category and no
  // priced rows were detected, just return plain seats list
  const categories = Object.keys(categoryGroups);
  if (categories.length === 1 && categories[0] === 'Standard') {
    return seats.join(', ');
  }

  // Format as "Category (seat1, seat2), Category2 (seat3, seat4)"
  return Object.entries(categoryGroups)
    .map(([category, seatList]) => `${category} (${seatList.join(', ')})`)
    .join(', ');
}

// Prefer group-based mapping when available: "Category (A1)"
function getSeatCategory(seat: string, seatToGroup: Record<string, string>, fallbackAuditoriumData: any): string | undefined {
  const key = String(seat).trim().toUpperCase();
  const norm = normalizeSeatKey(seat);
  const groupCat = seatToGroup[key] || seatToGroup[norm];
  if (groupCat) return groupCat;
  const rowInfo = getSeatPriceCategory(seat, fallbackAuditoriumData);
  return rowInfo?.category;
}

function formatSeatsWithGroups(seats: string[], seatToGroup: Record<string, string>, fallbackAuditoriumData: any) {
  if (!Array.isArray(seats) || seats.length === 0) return '';
  // Build category -> seats[] using group mapping first, then row fallback
  const grouped: Record<string, string[]> = {};
  for (const s of seats) {
    const cat = getSeatCategory(s, seatToGroup, fallbackAuditoriumData) || 'Standard';
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(s);
  }
  return Object.entries(grouped)
    .map(([cat, list]) => `${cat} (${list.join(', ')})`)
    .join(', ');
}

function formatSeatCategoriesOnly(seats: string[], seatToGroup: Record<string, string>, fallbackAuditoriumData: any) {
  if (!Array.isArray(seats) || seats.length === 0) return '';
  const set = new Set<string>();
  seats.forEach((s) => {
    const cat = getSeatCategory(s, seatToGroup, fallbackAuditoriumData);
    if (cat) set.add(cat);
  });
  return Array.from(set).join(', ');
}

function ordinal(n: number) {
  const s = ["th","st","nd","rd"], v = n % 100;
  return n + (s[(v-20)%10] || s[v] || s[0]);
}

async function getEventTimeString(eventId: string) {
  if (!eventId) return '';
  const url = buildAbsoluteUrl(`/api/events/${eventId}`);
  try {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) {
      return '';
    }
    const ev = await r.json();
    // If explicit time string exists, prefer it when date is absent
    if (typeof ev?.time === 'string' && ev.time.trim()) {
      // If there is a separate date field as well, we will try to format nicely below.
      // Otherwise, return the time string as-is.
      if (!ev?.date && !ev?.start && !ev?.datetime && !ev?.startTime) {
        return String(ev.time);
      }
    }

    const dateStr = ev?.date || ev?.startTime || ev?.start || ev?.datetime || ev?.time;
    if (!dateStr) return '';
    
    // Handle different date formats
    let d: Date;
    if (typeof dateStr === 'string') {
      d = new Date(dateStr);
    } else if (dateStr instanceof Date) {
      d = dateStr;
    } else if (dateStr.$date) {
      // MongoDB date format
      d = new Date(dateStr.$date);
    } else {
      d = new Date(dateStr);
    }
    
    if (isNaN(d.getTime())) {
      // Fall back to raw time string if provided
      if (typeof ev?.time === 'string' && ev.time.trim()) return String(ev.time);
      return '';
    }
    
    const month = d.toLocaleString('en-US', { month: 'long' });
    const day = ordinal(d.getDate());
    const year = d.getFullYear();
    const weekday = d.toLocaleString('en-US', { weekday: 'long' });
    const hour = d.toLocaleString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    return `${month} ${day} ${year}, ${weekday} | From ${hour}`;
  } catch {
    return '';
  }
}

export default async function Ticket({ params }: any) {
  const resolvedParams = await params;
  const booking = await getBooking(resolvedParams.id);
  if(!booking) return notFound();
  
  const resolvedEventName = booking.eventName || (booking.eventId ? await getEventName(booking.eventId) : '');
  // Deep debug of event/auditorium API responses
  // (debug removed)
  // Load auditorium data first so we can use its name for Venue when available
  const auditoriumData = booking.eventId ? await getAuditoriumDataForSeats(booking.eventId, booking.seats) : null;
  const auditoriumVenueName = auditoriumData?.name || (booking.eventId ? await getAuditoriumName(booking.eventId) : '');
  const venueFromEventDoc = booking.eventId ? await getVenueFromEvent(booking.eventId) : '';
  const fallbackVenueName = getVenueFromEventName(resolvedEventName);
  const venueName = auditoriumVenueName || venueFromEventDoc || fallbackVenueName;
  const apiTimeString = booking.eventId ? await getEventTimeString(booking.eventId) : '';
  const fallbackTimeString = getTimeFromEventName(resolvedEventName);
  const timeString = apiTimeString || fallbackTimeString;

  // Debug venue/time resolution (server console only)
  // (debug removed)
  const seatToGroup = booking.eventId ? await getSeatGroupMap(booking.eventId) : {};
  
  
  
  // No debug info in production
  
  // Determine ticket background color based on status
  const isReserved = booking.status === 'RESERVED';
  const isPaid = booking.status === 'PAID' || booking.status === 'BOOKED';
  const ticketBgClass = isReserved ? 'bg-amber-50' : isPaid ? 'bg-green-50' : 'bg-white';
  const headerBgClass = isReserved ? 'bg-gradient-to-r from-amber-600 to-orange-600' : 'bg-gradient-to-r from-slate-800 to-slate-700';
  
  return (
    <div className="max-w-xl mx-auto">
      <div className={`${ticketBgClass} rounded-2xl shadow-lg ring-1 ring-black/5 overflow-hidden`}>
        {/* Header */}
        <div className={`px-6 py-5 ${headerBgClass} text-white flex items-center justify-between`}>
          <div>
            <p className="text-xs uppercase tracking-wider text-white/70">Booking ID</p>
            <h3 className="text-2xl font-semibold">#{booking.bookingId}</h3>
            {isReserved && (
              <span className="inline-block mt-2 px-3 py-1 bg-amber-400 text-amber-900 text-xs font-bold rounded-full">
                RESERVED
              </span>
            )}
            {isPaid && (
              <span className="inline-block mt-2 px-3 py-1 bg-green-400 text-green-900 text-xs font-bold rounded-full">
                PAID
              </span>
            )}
          </div>
          {/* App Icon Logo */}
          <div className="flex items-center">
            <img 
              src="/app-icon.png" 
              alt="App Logo" 
              className="h-12 w-17 object-contain"
            />
          </div>
        </div>

        

        {/* Body */}
        <div className="px-6 py-5">
          {/* Event / Venue / Time */}
          <div className="mb-4">
            {resolvedEventName && (
              <p className="text-xl font-semibold text-slate-800">Event: <span className="font-semibold text-red-600">{resolvedEventName}</span></p>
            )}
            {venueName ? (
              <p className='font-semibold text-lg text-slate-800 mt-1'>Venue: <span className="font-semibold   text-slate-700 ">{venueName}</span></p>
            ) : (
              <p className='font-semibold text-lg text-slate-800 mt-1'>Venue: <span className="font-medium text-slate-500 italic">Venue information not available</span></p>
            )}
            {timeString ? (
              <p className="text-slate-700 text-lg font-semibold mt-1">Time: <span className="font-medium ">{timeString}</span></p>
            ) : (
              <p className="text-slate-700 text-lg font-semibold mt-1">Time: <span className="font-medium text-slate-500 italic">Time information not available</span></p>
            )}
          </div>

          {/* Info grid */}
          <div className="grid grid-cols-2 gap-3 mb-5">
            <div className="bg-slate-50 rounded-lg p-3">
              <p className="text-xs text-slate-500">Name</p>
              <p className="font-medium text-slate-800">{booking.name}</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-3">
              <p className="text-xs text-slate-500">Phone</p>
              <p className="font-medium text-slate-800">{booking.phone || 'N/A'}</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-3">
              <p className="text-xs text-slate-500">Ticket Order Number</p>
              <p className="font-medium text-slate-800">
                {booking.ticketnumber || booking.bookingNumber || booking.ticketNumber || 'N/A'}
              </p>
            </div>
            <div className="bg-slate-50 rounded-lg p-3">
              <p className="text-xs text-slate-500">Seats</p>
              <p className="font-semibold text-slate-800">
                {Array.isArray(booking.seats) ? formatSeatsWithGroups(booking.seats, seatToGroup, auditoriumData) : ''}
              </p>
            </div>
            <div className="bg-slate-50 rounded-lg p-3">
              <p className="text-xs text-slate-500">Number of seats</p>
              <p className="font-semibold text-slate-800">{Array.isArray(booking.seats) ? booking.seats.length : 0}</p>
            </div>
            {booking?.showAmount !== false && (
              <div className={`rounded-lg p-3 ${isReserved ? 'bg-amber-100 border border-amber-300' : 'bg-slate-50'}`}>
                <p className="text-xs text-slate-500">{isReserved ? 'To Pay' : 'Amount'}</p>
                <p className={`font-semibold ${isReserved ? 'text-amber-900' : 'text-slate-900'}`}>₹{Number(booking.total || 0)}</p>
                {isReserved && (
                  <p className="text-xs text-amber-700 mt-1">⚠️ Payment Pending</p>
                )}
              </div>
            )}
          </div>

          {/* Reserved Payment Notice */}
          {isReserved && (
            <div className="mb-4 p-4 bg-amber-100 border-2 border-amber-400 rounded-xl">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-amber-200 rounded-lg">
                  <svg className="w-5 h-5 text-amber-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-amber-900 mb-1">Reservation - Payment Required</h4>
                  <p className="text-sm text-amber-800">
                    Your seats are reserved. Please contact the event organizer to complete payment and confirm your booking.
                  </p>
                  <p className="text-sm font-semibold text-amber-900 mt-2">
                    Amount to Pay: ₹{Number(booking.total || 0)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* QR */}
          <Suspense fallback={<div className="flex justify-center p-8"><div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600"></div></div>}>
            <QRCodeDisplay bookingId={booking.bookingId} booking={booking} />
          </Suspense>
        </div>
      </div>
      {/* Actions below the card */}
      <div className="mt-6 flex justify-center">
        <Suspense fallback={<div className="animate-pulse bg-gray-200 h-10 w-48 rounded-lg"></div>}>
          <WhatsAppShareButton booking={{...booking, eventName: resolvedEventName}} />
        </Suspense>
      </div>
    </div>
  );
}
