// /app/api/seats/block/route.ts
import { MongoClient, ObjectId } from "mongodb";
const client = new MongoClient(process.env.DATABASE_URL as string);
export async function POST(req: Request) {
  
  const db = client.db();
  const { eventId, seatIds, userId } = await req.json();

  if (!eventId || !Array.isArray(seatIds) || !userId)
    return Response.json({ message: "Invalid request" }, { status: 400 });

  // Check if any of these seats already blocked by someone else
  const existing = await db.collection("TempSeatBlocks").findOne({
    eventId,
    seatIds: { $in: seatIds },
    userId: { $ne: userId },
    expiresAt: { $gt: new Date() },
  });

  if (existing) {
    return Response.json({ message: "Some seats already blocked" }, { status: 400 });
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 10 * 60 * 1000); // 10 mins

  await db.collection("TempSeatBlocks").updateOne(
    { eventId, userId },
    {
      $addToSet: { seatIds: { $each: seatIds } },
      $set: { blockedAt: now, expiresAt },
    },
    { upsert: true }
  );

  return Response.json({ message: "Seats temporarily blocked", expiresAt });
}


// /app/api/seats/blocked/route.ts


export async function GET(req: Request) {
  try {
   

    const db = client.db();

    
    const { searchParams } = new URL(req.url);
    const eventId = searchParams.get("eventId");
    const userId = searchParams.get("userId");

    if (!eventId || !userId) {
      return Response.json({ message: "Missing eventId or userId" }, { status: 400 });
    }

    const record = await db.collection("TempSeatBlocks").findOne({
      eventId,
      userId,
      
    });

    return Response.json({
      seatIds: record?.seatIds || [],
      expiresAt: record?.expiresAt || null,
    });
  } catch (error) {
    console.error("❌ GET /seats/blocked error:", error);
    return Response.json(
      { message: "Internal server error", error: String(error) },
      { status: 500 }
    );
  }
}


// /app/api/seats/unblock/route.ts



// /app/api/seats/unblock/route.ts


export async function DELETE(req: Request) {
  try {
   

    const db = client.db();
    const body = await req.json();
    const { eventId, seatIds, userId } = body as {
      eventId: string;
      seatIds: string | string[];
      userId: string;
    };

    if (!eventId || !seatIds || !userId) {
      return Response.json({ message: "Invalid request" }, { status: 400 });
    }

    // Normalize seatIds → always array
    const seatsToRemove = Array.isArray(seatIds)
      ? seatIds
      : seatIds.split(",").map((s) => s.trim());

    const collection = db.collection<{
      eventId: string;
      userId: string;
      seatIds: string[];
      expiresAt: Date;
    }>("TempSeatBlocks");

    // ✅ Pull seatIds from array
    const result = await collection.findOneAndUpdate(
      { eventId, userId },
      { $pull: { seatIds: { $in: seatsToRemove } } },
      { returnDocument: "after" } // returns the updated document
    );

    const updatedDoc = result; // MongoDB driver returns doc under `value`

    if (!updatedDoc) {
      return Response.json({ message: "No record found" }, { status: 404 });
    }

    // ✅ If no seats left → delete the record entirely
    if (!updatedDoc.seatIds || updatedDoc.seatIds.length === 0) {
      await collection.deleteOne({ eventId, userId });
      return Response.json({
        message: "Seat(s) unblocked and record deleted",
      });
    }

    return Response.json({
      message: "Seat(s) unblocked",
      remainingSeats: updatedDoc.seatIds,
    });
  } catch (error) {
    console.error("❌ Unblock API Error:", error);
    return Response.json(
      { message: "Internal server error", error: String(error) },
      { status: 500 }
    );
  }
}

