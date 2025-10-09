import { NextRequest, NextResponse } from 'next/server';

import jwt from 'jsonwebtoken';
import { checkExistingBookings, checkSeatExists, createBooking, getBlockedSeats, getBookingByBookingId, getEventById, listSeatGroupsByEventId, newBooking } from '@/lib/mongodb-direct';
import { listBookingsByEventId } from '@/lib/mongodb-direct';
import { MongoClient } from 'mongodb';

async function sendViaTwilio(params: {
  to: string;
  body: string;
  channel: 'sms' | 'whatsapp';
}) {
  const { to, body, channel } = params;
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromSms = process.env.TWILIO_SMS_FROM; // e.g. +1XXXXXXXXXX
  const fromWhatsapp = process.env.TWILIO_WHATSAPP_FROM; // e.g. whatsapp:+14155238886

  if (!accountSid || !authToken) {
    console.error("❌ Twilio credentials missing");
    return { sent: false, reason: "twilio_not_configured" };
  }

  const base = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
  const from = channel === "whatsapp" ? fromWhatsapp : fromSms;
  if (!from) {
    console.error("❌ Missing Twilio 'from' number for channel:", channel);
    return { sent: false, reason: "from_not_configured" };
  }

  const form = new URLSearchParams();
  form.append("To", channel === "whatsapp" ? (to.startsWith("whatsapp:") ? to : `whatsapp:${to}`) : to);
  form.append("From", from);
  form.append("Body", body);

  console.log("📤 Sending via Twilio:", {
    To: form.get("To"),
    From: form.get("From"),
    Channel: channel,
  });

  const res = await fetch(base, {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(`${accountSid}:${authToken}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form,
  });

  const resText = await res.text();
  console.log("📨 Twilio Response:", res.status, resText);

  if (!res.ok) {
    return { sent: false, status: res.status, details: resText };
  }

  try {
    const data = JSON.parse(resText);
    console.log("✅ Twilio Message SID:", data.sid, "Status:", data.status);
  } catch (e) {
    console.warn("⚠️ Could not parse Twilio response JSON:", resText);
  }

  return { sent: true };
}



function toE164Guess(raw: string): string {
  const digits = (raw || '').replace(/[^0-9+]/g, '');
  if (digits.startsWith('+')) return digits;
  if (digits.length === 10) return `+91${digits}`; // default to India if no country code
  if (digits.length > 10 && !digits.startsWith('+')) return `+${digits}`;
  return digits || '';
}

export async function POST(req:Request) {
   const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");

    if (!['ORGANISER', 'USER','OWNER'].includes(current_userrole || '')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json();
    // Validate required fields
    if (!body.eventId || !body.name || !body.phone || !body.seats || body.seats.length === 0) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

     try {
  const existing = await checkSeatExists(body.eventId, body.seats);

  if (existing?.unavailable && existing.unavailable.length > 0) {
    // Some seats don’t exist — return 409 Conflict
    return NextResponse.json(
      {
        status: "error",
        message: "Some requested seats do not exist in this auditorium.",
        invalidSeats: existing.unavailable,
        validSeats: existing.available
      },
      { status: 409 }
    );
  }

  

} catch (error: any) {
  console.error("Error checking seats:", error);
  return NextResponse.json(
    { error: "Internal server error", details: error.message },
    { status: 500 }
  );
}

    try {
      const existing = await checkExistingBookings(body.eventId, body.seats);
      if (existing && existing.length > 0) {
        return NextResponse.json({ error: 'Seat already booked' , bookedSeats:existing[0].seats}, { status: 409 });
      }
    } catch (error:any) {
      // Ignore duplicate check errors and proceed
    }


    try {
      const blocked = await getBlockedSeats(body.eventId);
      console.log(blocked);
      const req = Array.isArray(body.seats) ? body.seats : [];
      console.log(req);
      const blockedSet = new Set(blocked || []);
      console.log(blockedSet);
      const intersects = req.some((s: string) => blockedSet.has(s));
      console.log(intersects);
      if (intersects) {
        return NextResponse.json({ error: 'Some seats are blocked' }, { status: 409 });
      }
    } catch {}


    const total = Number(body.total);
    const paid = Number(body.paid || 0);
    // Use provided remaining amount if specified, otherwise calculate it
    const remaining = body.remaining !== undefined ? Number(body.remaining) : (total - paid);
    const status = remaining <= 0 ? 'PAID' : 'PENDING'; // Consider overpayment as paid

    const newBookingdata= {
         
  eventId  :body.eventId ,    
  name:body.name,                 
  phone     : body.phone,        
  seats             :body.seats,
  total      :total,       
  paid        :     paid, 
  remaining     :remaining,    
  status         :status,   
  showUnPaidStatus:body.showUnPaidStatus,  
  createdBy      :{
    "user_id":current_userid,
    "user_role":current_userrole
  }   ,
  createdAt    :new Date()     
}

const res=await newBooking(newBookingdata);
const newbookingresult=await getBookingByBookingId(res.insertedId.toString());

// Attempt to send ticket link via WhatsApp and SMS (optional)
    try {
      console.log("I AM INSIDE TRY");
      // If the incoming request is from localhost, prefer relative URL (client will resolve to localhost)
      // Otherwise, use APP_BASE_URL if provided; if not, attempt to build absolute from headers
      const hdrHost = req.headers.get('x-forwarded-host') || req.headers.get('host') || '';
      const hdrProto = req.headers.get('x-forwarded-proto') || 'http';
      const envBase = process.env.APP_BASE_URL || '';
      const headerBase = hdrHost ? `${hdrProto}://${hdrHost}` : '';
      console.log("I AM INSIDE headerBase");
      // Always prefer APP_BASE_URL; otherwise fall back to headerBase (works on localhost too)
      const appBase = envBase || headerBase;
      const ticketUrl = appBase ? `${appBase}/ticket/${newbookingresult.id}` : `/ticket/${newbookingresult.id}`;

      const seatList = Array.isArray(newbookingresult.seats) ? newbookingresult.seats.join(', ') : '';
      const seatCount = Array.isArray(newbookingresult.seats) ? newbookingresult.seats.length : 0;
console.log("I AM INSIDE seatCount");
      // Helpers to resolve seat categories similar to ticket page
      const normalizeSeatKey = (seatId: string): string => {
        return String(seatId || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      };
console.log("I AM INSIDE normalizeSeatKey");
      const buildAbs = (p: string) => `${appBase}${p.startsWith('/') ? p : `/${p}`}`;
console.log("I AM INSIDE buildAbs");
      // Load seat groups (category mapping) for event
      let seatToGroup: Record<string, string> = {};
      try {
        console.log("I AM INSIDE newbookingresult.message.seats");
        console.log(newbookingresult.seats);
        seatToGroup = await listSeatGroupsByEventId(body.eventId,newbookingresult.seats);
        console.log("GROUP");
        console.log(seatToGroup);
       
        // seatToGroup=groups;
      } catch {}

      // Try to fetch auditorium rows to derive category by row when group not found
      let auditoriumRows: any[] = [];
      try {
        console.log("I AM INSIDE auditoriumRows");
        const r = await fetch(buildAbs(`/api/events/${newbookingresult.eventId || body.eventId}/auditorium`), { cache: 'no-store' });
        if (r.ok) {
          console.log("I AM INSIDE auditoriumRows");
          const aud = await r.json();
          if (aud && Array.isArray(aud.rows)) auditoriumRows = aud.rows;
        }
      } catch {}

      const labelOfRow = (row: any): string => {
        const raw = String(row?.label || '').trim().toUpperCase();
        if (!raw) return '';
        const m = raw.match(/[A-Z]/);
        return m ? m[0] : raw.charAt(0);
      };

      const categoryFromRow = (row: any): string | undefined => {
        return (
          row?.category || row?.categoryName || row?.groupName || row?.group || row?.priceCategory || row?.type || row?.name
        );
      };

      const findRowCategoryBySeat = (seatId: string): string | undefined => {
        const part = String(seatId || '').trim().toUpperCase();
        const rowLetter = part.includes('-') ? part.split('-').pop()!.charAt(0) : part.charAt(0);
        if (!rowLetter) return undefined;
        // flat rows
        const direct = auditoriumRows.find((row: any) => labelOfRow(row) === rowLetter);
        if (direct) return categoryFromRow(direct);
        // nested sections
        for (const item of auditoriumRows) {
          const sections = Array.isArray(item?.sections) ? item.sections : [];
          for (const section of sections) {
            const rows = Array.isArray(section?.rows) ? section.rows : [];
            const found = rows.find((row: any) => labelOfRow(row) === rowLetter);
            if (found) return categoryFromRow(found) || section?.category || section?.categoryName || section?.groupName || section?.group;
          }
        }
        return undefined;
      };

      // Build unique category names across seats
      let seatCategoryNames = 'Standard';
      try {
        const used = new Set<string>();
        if (Array.isArray(newbookingresult.seats)) {
          for (const s of newbookingresult.seats) {
            const key = String(s).trim().toUpperCase();
            const norm = normalizeSeatKey(s);
            const byGroup = seatToGroup[key] || seatToGroup[norm];
            const byRow = byGroup ? undefined : findRowCategoryBySeat(s);
            const cat = byGroup || byRow || 'Standard';
            used.add(cat);
          }
        }
        if (used.size > 0) seatCategoryNames = Array.from(used).join(', ');
      } catch {}

      // Rich WhatsApp format
      const whatsappMessage = [
        `🎫 Thank you for booking the ticket through tititai (Stage, Screen & Beyond).`,
        `Your Ticket Details`,
        ``,
        `🎭 Event: ${newbookingresult.eventName || 'Event'}`,
        `📋 Booking ID: ${newbookingresult.id}`,
        `👤 Name: ${newbookingresult.name}`,
        `📞 Phone: ${newbookingresult.phone || ''}`,
        `🔢 Number of seats: ${seatCount}`,
        `🎫 Seats: ${seatList}`,
        `🎫 Seat category: ${seatCategoryNames}`,
        ``,
        `🔗 View your ticket: ${ticketUrl}`,
        ``,
        `📱 QR Code for entry:`,
        `Please download and use the QR code image for entry.`
      ].join('\n');

      // Simple SMS format
      const smsMessage = [
        `Booking ${newbookingresult.id}`,
        `${newbookingresult.name}`,
        `Seats: ${seatList}`,
        `Remaining: ₹${newbookingresult.remaining}`,
        `Ticket: ${ticketUrl}`
      ].join('\n');

      const to = toE164Guess(newbookingresult.phone);
      if (to) {
        console.log(to);
        // fire and forget; don't block response on external providers
        sendViaTwilio({ to, body: smsMessage, channel: 'sms' }).catch((error)=>{console.log(error);});
        sendViaTwilio({ to, body: whatsappMessage, channel: 'whatsapp' }).catch((error)=>{console.log(error);});
      }
    } catch(error) {
      console.log(error);
    }

return NextResponse.json({ message: newbookingresult }, { status: 200 });


}

// export async function PATCH(req: Request) {
//   try {
//      const current_userid = req.headers.get("user-id");
//     const current_userrole = req.headers.get("user-role");

//     if (!['ORGANISER', 'USER'].includes(current_userrole || '')) {
//       return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
//     }
//     const body = await req.json();
//     // Validate required fields
//     if (!body.eventId || !body.name || !body.phone || !body.seats || body.seats.length === 0) {
//       return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
//     }
//     // Duplicate check using direct MongoDB
//     try {
//       const existing = await checkExistingBookings(body.eventId, body.seats);
//       if (existing && existing.length > 0) {
//         return NextResponse.json({ error: 'Some seats already booked' }, { status: 409 });
//       }
//     } catch (error:any) {
//       // Ignore duplicate check errors and proceed
//     }

//     // Blocked seats check
//     try {
//       const blocked = await getBlockedSeats(body.eventId);
//       const req = Array.isArray(body.seats) ? body.seats : [];
//       const blockedSet = new Set(blocked || []);
//       const intersects = req.some((s: string) => blockedSet.has(s));
//       if (intersects) {
//         return NextResponse.json({ error: 'Some seats are blocked' }, { status: 409 });
//       }
//     } catch {}
    
//     const total = Number(body.total);
//     const paid = Number(body.paid || 0);
//     // Use provided remaining amount if specified, otherwise calculate it
//     const remaining = body.remaining !== undefined ? Number(body.remaining) : (total - paid);
//     const status = remaining <= 0 ? 'PAID' : 'PENDING'; // Consider overpayment as paid
    
//     // Verify organiser owns the event and try to fetch event name for convenience
//     let eventName: string | undefined = undefined;
//     try {
//       const ev = await getEventById(body.eventId);
//       if (!ev) {
//         return NextResponse.json({ error: 'Event not found' }, { status: 404 });
//       }
      
      
//     } catch {}

//     // Generate per-event incremental booking number (starts at 1 per event)
//     // Store counter on Event document as `lastOrderNumber` and atomically $inc it
//     let bookingNumber: number | undefined = undefined;
//     try {
//       const uri = process.env.DATABASE_URL as string;
//       if (uri) {
//         const client = new MongoClient(uri);
//         await client.connect();
//         const db = client.db();
//         const events = db.collection('Event');
//         const bookingsCol = db.collection('Booking');
//         const { ObjectId } = await import('mongodb');
//         const buildQuery = () => {
//           try { return { _id: new ObjectId(body.eventId) }; } catch { return { _id: body.eventId as any }; }
//         };
//         const now = new Date();
//         // Ensure field exists; $inc will create if missing, starting from 0 → 1
//         const res = await events.findOneAndUpdate(
//           buildQuery(),
//           { $inc: { lastOrderNumber: 1 }, $set: { updatedAt: now } },
//           { returnDocument: 'after' as any }
//         );
//         let val = (res.value as any)?.lastOrderNumber;
//         if (typeof val === 'number') {
//           // Ensure sequence starts from 1
//           if (val < 1) {
//             val = 1;
//             await events.updateOne(buildQuery(), { $set: { lastOrderNumber: 1 } });
//           }
//           bookingNumber = val;
//         } else {
//           // Fallback: derive from existing bookings (best-effort; not strictly atomic)
//           const evIdVariants = [body.eventId];
//           try { evIdVariants.push(new ObjectId(body.eventId)); } catch {}
//           const existing = await bookingsCol
//             .find({ eventId: { $in: evIdVariants as any[] } }, { projection: { bookingNumber: 1 } })
//             .toArray();
//           const nums = existing
//             .map(d => (typeof d.bookingNumber === 'number' ? d.bookingNumber : parseInt(String(d.bookingNumber), 10)))
//             .filter(n => Number.isFinite(n));
//           bookingNumber = (nums.length ? Math.max(...nums) : 0) + 1;
//           // Try to persist it back to event for future accuracy
//           await events.updateOne(buildQuery(), { $set: { lastOrderNumber: bookingNumber } });
//         }
//         try { await client.close(); } catch {}
//       }
//     } catch {}

//     const numericBookingNumber = Number(bookingNumber);
//     const bookingData = { 
//       eventId: body.eventId, 
//       eventName,
     
//       bookingNumber: Number.isFinite(numericBookingNumber) ? numericBookingNumber : undefined,
//       name: body.name, 
//       phone: body.phone, 
//       seats: body.seats, 
//       total, 
//       paid, 
//       remaining, 
//       status,
//       showAmount: body.showAmount !== false,
//       showUnPaidStatus: body.showUnPaidStatus === true
//     };
    
//     const insertResult = await createBooking(bookingData);

//     const responseBooking = { ...bookingData, id: insertResult.insertedId };

//     // Attempt to send ticket link via WhatsApp and SMS (optional)
//     try {
//       // If the incoming request is from localhost, prefer relative URL (client will resolve to localhost)
//       // Otherwise, use APP_BASE_URL if provided; if not, attempt to build absolute from headers
//       const hdrHost = req.headers.get('x-forwarded-host') || req.headers.get('host') || '';
//       const hdrProto = req.headers.get('x-forwarded-proto') || 'http';
//       const envBase = process.env.APP_BASE_URL || '';
//       const headerBase = hdrHost ? `${hdrProto}://${hdrHost}` : '';
//       // Always prefer APP_BASE_URL; otherwise fall back to headerBase (works on localhost too)
//       const appBase = envBase || headerBase;
//       const ticketUrl = appBase ? `${appBase}/ticket/${responseBooking.id}` : `/ticket/${responseBooking.id}`;

//       const seatList = Array.isArray(responseBooking.seats) ? responseBooking.seats.join(', ') : '';
//       const seatCount = Array.isArray(responseBooking.seats) ? responseBooking.seats.length : 0;

//       // Helpers to resolve seat categories similar to ticket page
//       const normalizeSeatKey = (seatId: string): string => {
//         return String(seatId || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
//       };

//       const buildAbs = (p: string) => `${appBase}${p.startsWith('/') ? p : `/${p}`}`;

//       // Load seat groups (category mapping) for event
//       let seatToGroup: Record<string, string> = {};
//       try {
//         const groups = await listSeatGroupsByEventId(String(responseBooking.eventId || body.eventId));
//         if (Array.isArray(groups)) {
//           const map: Record<string, string> = {};
//           for (const g of groups) {
//             const name = g?.name || g?.category || 'Standard';
//             const seats: string[] = Array.isArray(g?.seats) ? g.seats : [];
//             for (const s of seats) {
//               if (!s) continue;
//               const k1 = String(s).trim().toUpperCase();
//               const k2 = normalizeSeatKey(s);
//               map[k1] = name;
//               map[k2] = name;
//             }
//           }
//           seatToGroup = map;
//         }
//       } catch {}

//       // Try to fetch auditorium rows to derive category by row when group not found
//       let auditoriumRows: any[] = [];
//       try {
//         const r = await fetch(buildAbs(`/api/events/${responseBooking.eventId || body.eventId}/auditorium`), { cache: 'no-store' });
//         if (r.ok) {
//           const aud = await r.json();
//           if (aud && Array.isArray(aud.rows)) auditoriumRows = aud.rows;
//         }
//       } catch {}

//       const labelOfRow = (row: any): string => {
//         const raw = String(row?.label || '').trim().toUpperCase();
//         if (!raw) return '';
//         const m = raw.match(/[A-Z]/);
//         return m ? m[0] : raw.charAt(0);
//       };

//       const categoryFromRow = (row: any): string | undefined => {
//         return (
//           row?.category || row?.categoryName || row?.groupName || row?.group || row?.priceCategory || row?.type || row?.name
//         );
//       };

//       const findRowCategoryBySeat = (seatId: string): string | undefined => {
//         const part = String(seatId || '').trim().toUpperCase();
//         const rowLetter = part.includes('-') ? part.split('-').pop()!.charAt(0) : part.charAt(0);
//         if (!rowLetter) return undefined;
//         // flat rows
//         const direct = auditoriumRows.find((row: any) => labelOfRow(row) === rowLetter);
//         if (direct) return categoryFromRow(direct);
//         // nested sections
//         for (const item of auditoriumRows) {
//           const sections = Array.isArray(item?.sections) ? item.sections : [];
//           for (const section of sections) {
//             const rows = Array.isArray(section?.rows) ? section.rows : [];
//             const found = rows.find((row: any) => labelOfRow(row) === rowLetter);
//             if (found) return categoryFromRow(found) || section?.category || section?.categoryName || section?.groupName || section?.group;
//           }
//         }
//         return undefined;
//       };

//       // Build unique category names across seats
//       let seatCategoryNames = 'Standard';
//       try {
//         const used = new Set<string>();
//         if (Array.isArray(responseBooking.seats)) {
//           for (const s of responseBooking.seats) {
//             const key = String(s).trim().toUpperCase();
//             const norm = normalizeSeatKey(s);
//             const byGroup = seatToGroup[key] || seatToGroup[norm];
//             const byRow = byGroup ? undefined : findRowCategoryBySeat(s);
//             const cat = byGroup || byRow || 'Standard';
//             used.add(cat);
//           }
//         }
//         if (used.size > 0) seatCategoryNames = Array.from(used).join(', ');
//       } catch {}

//       // Rich WhatsApp format
//       const whatsappMessage = [
//         `🎫 Thank you for booking the ticket through tititai (Stage, Screen & Beyond).`,
//         `Your Ticket Details`,
//         ``,
//         `🎭 Event: ${responseBooking.eventName || 'Event'}`,
//         `📋 Booking ID: ${responseBooking.id}`,
//         `👤 Name: ${responseBooking.name}`,
//         `📞 Phone: ${responseBooking.phone || ''}`,
//         `🔢 Number of seats: ${seatCount}`,
//         `🎫 Seats: ${seatList}`,
//         `🎫 Seat category: ${seatCategoryNames}`,
//         ``,
//         `🔗 View your ticket: ${ticketUrl}`,
//         ``,
//         `📱 QR Code for entry:`,
//         `Please download and use the QR code image for entry.`
//       ].join('\n');

//       // Simple SMS format
//       const smsMessage = [
//         `Booking ${responseBooking.id}`,
//         `${responseBooking.name}`,
//         `Seats: ${seatList}`,
//         `Remaining: ₹${responseBooking.remaining}`,
//         `Ticket: ${ticketUrl}`
//       ].join('\n');

//       const to = toE164Guess(responseBooking.phone);
//       if (to) {
//         // fire and forget; don't block response on external providers
//         sendViaTwilio({ to, body: smsMessage, channel: 'sms' }).catch(()=>{});
//         sendViaTwilio({ to, body: whatsappMessage, channel: 'whatsapp' }).catch(()=>{});
//       }
//     } catch {}

//     return NextResponse.json(responseBooking);
    
//   } catch (error:any) {
//     return NextResponse.json({ 
//       error: 'Failed to create booking', 
//       message: error?.message || 'Unknown error occurred'
//     }, { status: 500 });
//   }
// }

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const eventId = params.id;
    const authHeader = request.headers.get('authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Authorization token required' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret') as any;
      
      // Verify gate keeper has access to this event
      if (decoded.role === 'GATEKEEPER' && decoded.eventId !== eventId) {
        return NextResponse.json(
          { error: 'Access denied to this event' },
          { status: 403 }
        );
      }
      // Verify organiser only accesses their own event
      if (decoded.role === 'ORGANISER') {
        try {
          const ev = await getEventById(eventId);
          if (ev && ev.orgId && String(ev.orgId) !== String(decoded.orgId || '')) {
            return NextResponse.json(
              { error: 'Forbidden: event does not belong to organiser' },
              { status: 403 }
            );
          }
        } catch {}
      }
    } catch (error) {
      return NextResponse.json(
        { error: 'Invalid token', err: error.toString() },
        { status: 401 }
      );
    }

    // Get all bookings for this event using MongoDB
    const bookings = await listBookingsByEventId(eventId);

    return NextResponse.json(bookings);

  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}