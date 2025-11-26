import { NextRequest, NextResponse } from "next/server";
import { MongoClient, ObjectId } from "mongodb";

const dbUrl = process.env.DATABASE_URL as string;
if (!dbUrl) throw new Error("DATABASE_URL is required");

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string; ticketCode: string } } // correct param names
) {
  const eventId = params.id; // first slug from [id]
  const ticketCode = params.ticketCode; // second slug from [ticketCode]
  const current_userrole = req.headers.get("user-role") || "";

  if (!["GATEKEEPER"].includes(current_userrole.toUpperCase())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const client = new MongoClient(dbUrl);

  try {
    await client.connect();
    const db = client.db("bookmyseat");

    // 1️⃣ Get booking by _id, bookingId, or ticketnumber
    const booking = await db.collection("Booking").findOne({
      eventId,
      $or: [
        { _id: ObjectId.isValid(ticketCode) ? new ObjectId(ticketCode) : undefined },
        { bookingId: ticketCode },
        { ticketnumber: ticketCode },
      ].filter(Boolean), // remove undefined
    });

    if (!booking) {
      return NextResponse.json(
        { error: "Invalid Ticket / Booking Not Found" },
        { status: 404 }
      );
    }

    const ticketnumber = String(booking.ticketnumber);
    const totalSeats = Array.isArray(booking.seats) ? booking.seats.length : 1;

    // 2️⃣ Count scans
    const scanCount = await db.collection("Scan").countDocuments({
      ticketnumber,
      type: "IN",
    });

    const remainingCount = Math.max(0, totalSeats - scanCount);
    const status =
      remainingCount === 0
        ? "FULLY_ENTERED"
        : scanCount > 0
        ? "PARTIALLY_ENTERED"
        : "NOT_ENTERED";

    return NextResponse.json({
      ok: true,
      details: {
        bookingId: booking.bookingId,
        ticketnumber,
        eventId: booking.eventId,
        name: booking.name || "",
        phone: booking.phone || "",
        seats: booking.seats || [],
        totalSeats,
        enteredCount: scanCount,
        remainingCount,
        status,
      },
    });
  } catch (e) {
    console.error("Scan fetch error:", e);
    return NextResponse.json(
      { error: "Failed to fetch scan details" },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}
