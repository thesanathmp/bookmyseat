import { NextRequest, NextResponse } from "next/server";
import { MongoClient } from "mongodb";

const dbUrl = process.env.DATABASE_URL as string;
if (!dbUrl) throw new Error("DATABASE_URL is required");

const client = new MongoClient(dbUrl);

export async function GET(
  request: NextRequest,
  { params }: { params: { ticketnumber: string } }
) {
  try {
    const { ticketnumber } = params;
    const role = request.headers.get("user-role");

    if (!["GATEKEEPER"].includes(role?.toUpperCase() || "")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await client.connect();
    const db = client.db("bookmyseat");

    // Try search by both bookingId and ticketnumber
    let booking = await db.collection("Booking").findOne({
      $or: [
        { bookingId: ticketnumber },               // "8QHJQIKV"
        { ticketnumber: Number(ticketnumber) },    // 11
        { ticketnumber: ticketnumber },            // "11"
      ],
    });

    if (!booking) {
      return NextResponse.json(
        { error: "Booking not found" },
        { status: 404 }
      );
    }

    // Find scan record (single document per ticket)
    const scan = await db.collection("Scan").findOne({
      bookingId: booking._id.toString(),
    });

    const totalSeats = booking.seats?.length || 0;
    const entered = scan?.enteredCount || 0;
    const remaining = totalSeats - entered;

    const status =
      remaining === 0
        ? "FULLY_ENTERED"
        : entered > 0
        ? "PARTIALLY_ENTERED"
        : "NOT_ENTERED";

    return NextResponse.json({
      success: true,
      booking,
      scanDetails: scan || null,
      entryStatus: {
        status,
        totalSeats,
        entered,
        remaining,
      },
    });
  } catch (err) {
    console.error("SCAN FETCH ERROR:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}
