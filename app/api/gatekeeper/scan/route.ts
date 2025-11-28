import { NextRequest, NextResponse } from "next/server";
import { MongoClient, ObjectId } from "mongodb";

const dbUrl = process.env.DATABASE_URL as string;
if (!dbUrl) throw new Error("DATABASE_URL is required");

const client = new MongoClient(dbUrl);

export async function POST(request: NextRequest) {
  try {
    const { bookingId, bookingNumber, eventId, type, entryCount } =
      await request.json();

    const current_userrole = request.headers.get("user-role");
    if (!["GATEKEEPER"].includes(current_userrole?.toUpperCase() || "")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if ((!bookingId && !bookingNumber) || !eventId || !type) {
      return NextResponse.json(
        { error: "Booking identifier, event ID, and scan type are required" },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db("bookmyseat");

    let booking: any = null;
    if (bookingId) {
      booking = await db.collection("Booking").findOne({ _id: new ObjectId(bookingId) });
    } else {
      booking = await db.collection("Booking").findOne({
        eventId: String(eventId),
        ticketnumber: String(bookingNumber),
      });
    }

    if (!booking) {
      return NextResponse.json(
        { error: "Invalid booking or booking not found for this event" },
        { status: 409 }
      );
    }

    if (String(booking.eventId) !== String(eventId)) {
      return NextResponse.json(
        { error: "Ticket belongs to a different event" },
        { status: 403 }
      );
    }

    const totalSeats = booking.seats.length;
    const scanCollection = db.collection("Scan");

    const existingRecord = await scanCollection.findOne({
      bookingId: String(booking._id),
      ticketnumber: String(booking.ticketnumber),
      eventId: String(eventId),
    });

    const enteredCount = existingRecord?.enteredCount || 0;
    const remainingCount = totalSeats - enteredCount;

    /* ---------- STATUS REQUEST ---------- */
    if (type === "STATUS") {
      const statusValue =
        remainingCount === 0
          ? "FULLY_ENTERED"
          : enteredCount > 0
          ? "PARTIALLY_ENTERED"
          : "NOT_ENTERED";

      return NextResponse.json({
        success: true,
        message: "Status fetched successfully",
        booking,
        entryStatus: {
          status: statusValue,
          totalSeats,
          enteredCount,
          remainingCount,
        },
      });
    }

    /* ---------- ONLY IN SCAN ALLOWED ---------- */
    if (type !== "IN") {
      return NextResponse.json(
        { error: "Only IN scanning is supported right now" },
        { status: 400 }
      );
    }

    if (enteredCount >= totalSeats) {
      return NextResponse.json(
        {
          error: "All guests have already entered",
          status: "FULLY_ENTERED",
          totalSeats,
          enteredCount,
          remainingCount: 0,
        },
        { status: 409 }
      );
    }

    let entryCountToProcess = entryCount || 1;

    /* ❗ NEW RULE: If entryCount > remaining seats → throw error */
    if (entryCountToProcess > remainingCount) {
      return NextResponse.json(
        {
          error: `Only ${remainingCount} seats remaining`,
          totalSeats,
          enteredCount,
          remainingSeats: remainingCount,
          requestedEntryCount: entryCountToProcess,
        },
        { status: 409 }
      );
    }

    const newEnteredCount = enteredCount + entryCountToProcess;
    const newRemainingCount = totalSeats - newEnteredCount;
    const entryStatus =
      newRemainingCount === 0 ? "FULLY_ENTERED" : "PARTIALLY_ENTERED";

    const scanData = {
      type,
      entryCount: entryCountToProcess,
      scanTime: new Date(),
    };

    if (!existingRecord) {
      await scanCollection.insertOne({
        bookingId: String(booking._id),
        eventId,
        bookingNumber:booking.bookingId,
        ticketnumber: String(booking.ticketnumber),
        totalSeats,
        enteredCount: newEnteredCount,
        remainingSeats: newRemainingCount,
        entryStatus,
        scans: [scanData],
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    } else {
      await scanCollection.updateOne(
        { _id: existingRecord._id },
        {
          $set: {
            enteredCount: newEnteredCount,
            remainingSeats: newRemainingCount,
            entryStatus,
            updatedAt: new Date(),
          },
          $push: { scans: scanData },
        }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Entry recorded successfully`,
      booking,
      scan: scanData,
      entryStatus: {
        status: entryStatus,
        totalSeats,
        enteredCount: newEnteredCount,
        remainingCount: newRemainingCount,
      },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}
