import { NextRequest, NextResponse } from "next/server";
import { MongoClient, ObjectId } from "mongodb";

const dbUrl = process.env.DATABASE_URL as string;
if (!dbUrl) throw new Error("DATABASE_URL is required");

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const eventId = params.id as string;
  const current_userrole = _req.headers.get("user-role");

  if (!["ORGANISER", "OWNER"].includes(current_userrole || "")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const client = new MongoClient(dbUrl);

  try {
    await client.connect();
    const db = client.db("bookmyseat");

    // 1️⃣ Get all IN scans for this event
    const rawScans = await db
      .collection("Scan")
      .find({ eventId, type: "IN" })
      .sort({ createdAt: 1 })
      .toArray();

    // 2️⃣ Aggregate counts by ticketnumber (ticket-level tracking)
    const scans = await db
      .collection("Scan")
      .aggregate([
        { $match: { eventId, type: "IN" } },
        { $sort: { createdAt: 1 } },
        {
          $group: {
            _id: "$ticketnumber",
            bookingId: { $first: "$bookingId" },
            enteredCount: { $sum: 1 },
            lastScanAt: { $max: "$createdAt" },
          },
        },
        {
          $project: {
            ticketnumber: "$_id",
            bookingId: 1,
            enteredCount: 1,
            lastScanAt: 1,
            _id: 0,
          },
        },
      ])
      .toArray();

    // 3️⃣ Extract unique ticketnumbers and bookingIds
    const ticketnumbers = scans.map((s: any) => s.ticketnumber);
    const bookingIds = scans.map((s: any) => s.bookingId).filter(Boolean);
    const objectIds = bookingIds
      .filter(ObjectId.isValid)
      .map((id) => new ObjectId(id));

    // 4️⃣ Fetch bookings using ticketnumber or bookingId
    const bookings = await db
      .collection("Booking")
      .find({
        $or: [
          { ticketnumber: { $in: ticketnumbers } },
          { _id: { $in: objectIds } },
          { bookingId: { $in: bookingIds } },
        ],
      })
      .toArray();

    console.log("Fetched bookings:", bookings);

    // 5️⃣ Create lookup maps
    const byTicket: Record<string, any> = {};
    for (const b of bookings) {
      if (b.ticketnumber != null) byTicket[String(b.ticketnumber)] = b;
      byTicket[String(b._id)] = b;
      if (b.bookingId) byTicket[b.bookingId] = b;
    }

    // 6️⃣ Summarized scan data per ticket
    const rows = scans.map((s: any) => {
      const b = byTicket[String(s.ticketnumber)] || {};
      const totalSeats = Array.isArray(b.seats) ? b.seats.length : 1;
      const remainingCount = Math.max(0, totalSeats - (s.enteredCount || 0));
      const status =
        remainingCount === 0
          ? "FULLY_ENTERED"
          : s.enteredCount > 0
          ? "PARTIALLY_ENTERED"
          : "NOT_ENTERED";

      return {
        ticketnumber: s.ticketnumber,
        bookingId: s.bookingId,
        name: b.name || "",
        phone: b.phone || "",
        seats: b.seats || [],
        totalSeats,
        enteredCount: s.enteredCount || 0,
        remainingCount,
        status,
        lastScanAt: s.lastScanAt || null,
      };
    });

    // 7️⃣ Detailed scan timeline
    const totalByTicket: Record<string, number> = {};
    for (const b of bookings) {
      totalByTicket[String(b.ticketnumber)] = Array.isArray(b.seats)
        ? b.seats.length
        : 1;
    }

    const enteredSoFar: Record<string, number> = {};
    const events = rawScans.map((scan: any) => {
      const tno = String(scan.ticketnumber);
      const booking = byTicket[tno] || {};
      const total =
        totalByTicket[tno] ??
        (Array.isArray(booking.seats) ? booking.seats.length : 1);

      enteredSoFar[tno] = (enteredSoFar[tno] || 0) + 1;
      const entered = enteredSoFar[tno];
      const remaining = Math.max(0, total - entered);
      const status = remaining === 0 ? "FULLY_ENTERED" : "PARTIALLY_ENTERED";

      return {
        ticketnumber: tno,
        bookingId: scan.bookingId,
        name: booking.name || "",
        phone: booking.phone || "",
        seats: booking.seats || [],
        totalSeats: total,
        enteredSoFar: entered,
        remainingAfter: remaining,
        status,
        scannedAt: scan.createdAt || null,
        scanId: scan._id?.toString?.(),
      };
    });

    return NextResponse.json({ ok: true, scans: rows, events });
  } catch (err: any) {
    console.error("Scan fetch error:", err);
    return NextResponse.json(
      { error: "Failed to fetch scans" },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}
