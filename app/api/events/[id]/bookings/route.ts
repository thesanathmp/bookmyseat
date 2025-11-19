import { NextRequest, NextResponse } from "next/server";
import { customAlphabet } from "nanoid";

import jwt from "jsonwebtoken";
import {
  checkExistingBookings,
  checkSeatExists,
  createBooking,
  createNotification,
  getBlockedSeats,
  getBookingByBookingId,
  getEventById,
  listRecentBookings,
  listSeatGroupsByEventId,
  newBooking,
} from "@/lib/mongodb-direct";
import { listBookingsByEventId } from "@/lib/mongodb-direct";
import { MongoClient } from "mongodb";
import { GeneratingTokensSharp } from "@mui/icons-material";

async function sendViaTwilio(params: {
  to: string;
  body: string;
  channel: "sms" | "whatsapp";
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
  form.append(
    "To",
    channel === "whatsapp"
      ? to.startsWith("whatsapp:")
        ? to
        : `whatsapp:${to}`
      : to
  );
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
      Authorization:
        "Basic " + Buffer.from(`${accountSid}:${authToken}`).toString("base64"),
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
  const digits = (raw || "").replace(/[^0-9+]/g, "");
  if (digits.startsWith("+")) return digits;
  if (digits.length === 10) return `+91${digits}`; // default to India if no country code
  if (digits.length > 10 && !digits.startsWith("+")) return `+${digits}`;
  return digits || "";
}

function generateId() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let id = "";
  for (let i = 0; i < 8; i++) {
    id += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return id;
}

export async function POST(req: Request) {
  const current_userid = req.headers.get("user-id");
  const current_userrole = req.headers.get("user-role");

  if (!["ORGANISER", "USER", "OWNER"].includes(current_userrole || "")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  // Validate required fields
  if (
    !body.eventId ||
    !body.name ||
    !body.phone ||
    !body.seats ||
    body.seats.length === 0
  ) {
    return NextResponse.json(
      { error: "Missing required fields" },
      { status: 400 }
    );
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
          validSeats: existing.available,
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
      return NextResponse.json(
        { error: "Seat already booked by someone", bookedSeats: existing[0].seats },
        { status: 409 }
      );
    }
  } catch (error: any) {
    // Ignore duplicate check errors and proceed
  }

  try {
    const blocked = await getBlockedSeats(body.eventId);

    const req = Array.isArray(body.seats) ? body.seats : [];

    const blockedSet = new Set(blocked || []);

    const intersects = req.some((s: string) => blockedSet.has(s));

    if (intersects) {
      return NextResponse.json(
        { error: "Some seats are blocked by someone" },
        { status: 409 }
      );
    }
  } catch {}
  const bookingnumber = customAlphabet(
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
    8
  );
  const total = Number(body.total);
  const paid = Number(body.paid || 0);
  // Use provided remaining amount if specified, otherwise calculate it
  const remaining =
    body.remaining !== undefined ? Number(body.remaining) : total - paid;
  const status =
    current_userrole != "ORGANISER" && paid == 0
      ? "RESERVED"
      : current_userrole != "ORGANISER" && remaining <= 0
      ? "PAID"
      : current_userrole == "ORGANISER" && remaining <= 0
      ? "PAID"
      : "PENDING"; // Consider overpayment as paid
  const bookingdetails = await listRecentBookings(body.eventId);
  const newBookingdata = {
    eventId: body.eventId,
    bookingId: bookingnumber(),
    ticketnumber: bookingdetails.length + 1,
    name: body.name,
    phone: body.phone,
    seats: body.seats,
    total: total,
    paid: paid,
    remaining: remaining,
    status: status,
    showUnPaidStatus: body.showUnPaidStatus,
    food: body.food,
    createdBy: {
      user_id: current_userid,
      user_role: current_userrole,
    },
    createdAt: new Date(),
  };

  const res = await newBooking(
    newBookingdata,
    current_userid,
    current_userrole
  );

  const newbookingresult = await getBookingByBookingId(
    res.insertedId.toString()
  );

  // Convert MongoDB _id to string for proper JSON serialization
  if (newbookingresult && newbookingresult._id) {
    (newbookingresult as any).id = newbookingresult._id.toString();
    (newbookingresult as any).bookingId = newbookingresult._id.toString();
  }

  // Attempt to send ticket link via WhatsApp and SMS (optional)
  try {
    // If the incoming request is from localhost, prefer relative URL (client will resolve to localhost)
    // Otherwise, use APP_BASE_URL if provided; if not, attempt to build absolute from headers
    const hdrHost =
      req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
    const hdrProto = req.headers.get("x-forwarded-proto") || "http";
    const envBase = process.env.APP_BASE_URL || "";
    const headerBase = hdrHost ? `${hdrProto}://${hdrHost}` : "";

    // Always prefer APP_BASE_URL; otherwise fall back to headerBase (works on localhost too)
    const appBase = envBase || headerBase;
    const ticketUrl = appBase
      ? `${appBase}/ticket/${newbookingresult.id}`
      : `/ticket/${newbookingresult.id}`;

    const seatList = Array.isArray(newbookingresult.seats)
      ? newbookingresult.seats.join(", ")
      : "";
    const seatCount = Array.isArray(newbookingresult.seats)
      ? newbookingresult.seats.length
      : 0;

    // Helpers to resolve seat categories similar to ticket page
    const normalizeSeatKey = (seatId: string): string => {
      return String(seatId || "")
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "");
    };

    const buildAbs = (p: string) =>
      `${appBase}${p.startsWith("/") ? p : `/${p}`}`;

    // Load seat groups (category mapping) for event
    let seatToGroup: Record<string, string> = {};
    try {
      seatToGroup = await listSeatGroupsByEventId(
        body.eventId,
        newbookingresult.seats
      );

      // seatToGroup=groups;
    } catch {}

    // Try to fetch auditorium rows to derive category by row when group not found
    let auditoriumRows: any[] = [];
    try {
      const r = await fetch(
        buildAbs(
          `/api/events/${newbookingresult.eventId || body.eventId}/auditorium`
        ),
        { cache: "no-store" }
      );
      if (r.ok) {
        const aud = await r.json();
        if (aud && Array.isArray(aud.rows)) auditoriumRows = aud.rows;
      }
    } catch {}

    const labelOfRow = (row: any): string => {
      const raw = String(row?.label || "")
        .trim()
        .toUpperCase();
      if (!raw) return "";
      const m = raw.match(/[A-Z]/);
      return m ? m[0] : raw.charAt(0);
    };

    const categoryFromRow = (row: any): string | undefined => {
      return (
        row?.category ||
        row?.categoryName ||
        row?.groupName ||
        row?.group ||
        row?.priceCategory ||
        row?.type ||
        row?.name
      );
    };

    const findRowCategoryBySeat = (seatId: string): string | undefined => {
      const part = String(seatId || "")
        .trim()
        .toUpperCase();
      const rowLetter = part.includes("-")
        ? part.split("-").pop()!.charAt(0)
        : part.charAt(0);
      if (!rowLetter) return undefined;
      // flat rows
      const direct = auditoriumRows.find(
        (row: any) => labelOfRow(row) === rowLetter
      );
      if (direct) return categoryFromRow(direct);
      // nested sections
      for (const item of auditoriumRows) {
        const sections = Array.isArray(item?.sections) ? item.sections : [];
        for (const section of sections) {
          const rows = Array.isArray(section?.rows) ? section.rows : [];
          const found = rows.find((row: any) => labelOfRow(row) === rowLetter);
          if (found)
            return (
              categoryFromRow(found) ||
              section?.category ||
              section?.categoryName ||
              section?.groupName ||
              section?.group
            );
        }
      }
      return undefined;
    };

    // Build unique category names across seats
    let seatCategoryNames = "Standard";
    try {
      const used = new Set<string>();
      if (Array.isArray(newbookingresult.seats)) {
        for (const s of newbookingresult.seats) {
          const key = String(s).trim().toUpperCase();
          const norm = normalizeSeatKey(s);
          const byGroup = seatToGroup[key] || seatToGroup[norm];
          const byRow = byGroup ? undefined : findRowCategoryBySeat(s);
          const cat = byGroup || byRow || "Standard";
          used.add(cat);
        }
      }
      if (used.size > 0) seatCategoryNames = Array.from(used).join(", ");
    } catch {}

    // Rich WhatsApp format
    const whatsappMessage = [
      `🎫 Thank you for booking the ticket through tititai (Stage, Screen & Beyond).`,
      `Your Ticket Details`,
      ``,
      `🎭 Event: ${newbookingresult.eventName || "Event"}`,
      `📋 Booking ID: ${newbookingresult.id}`,
      `👤 Name: ${newbookingresult.name}`,
      `📞 Phone: ${newbookingresult.phone || ""}`,
      `🔢 Number of seats: ${seatCount}`,
      `🎫 Seats: ${seatList}`,
      `🎫 Seat category: ${seatCategoryNames}`,
      ``,
      `🔗 View your ticket: ${ticketUrl}`,
      ``,
      `📱 QR Code for entry:`,
      `Please download and use the QR code image for entry.`,
    ].join("\n");

    // Simple SMS format
    const smsMessage = [
      `Booking ${newbookingresult.id}`,
      `${newbookingresult.name}`,
      `Seats: ${seatList}`,
      `Remaining: ₹${newbookingresult.remaining}`,
      `Ticket: ${ticketUrl}`,
    ].join("\n");

    const to = toE164Guess(newbookingresult.phone);
    // if (to) {
    //   console.log(to);
    //   // fire and forget; don't block response on external providers
    //   sendViaTwilio({ to, body: smsMessage, channel: 'sms' }).catch((error)=>{console.log(error);});
    //   sendViaTwilio({ to, body: whatsappMessage, channel: 'whatsapp' }).catch((error)=>{console.log(error);});
    // }
  } catch (error) {
    console.log(error);
  }

  return NextResponse.json({ message: newbookingresult }, { status: 200 });
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const eventId = params.id;

    const url = new URL(request.url);
    const search = url.searchParams.get("status") || "";

    // Get all bookings for this event using MongoDB
    const bookings = await listBookingsByEventId(eventId, "event", search);

    // Transform bookings to include bookingId and id fields for consistency
    const transformedBookings = bookings.map((booking: any) => {
      const transformed = { ...booking };
      if (booking._id) {
        transformed.id = booking._id.toString();
        transformed.bookingId = booking._id.toString();
      }
      return transformed;
    });

    return NextResponse.json(transformedBookings);
  } catch (error) {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
