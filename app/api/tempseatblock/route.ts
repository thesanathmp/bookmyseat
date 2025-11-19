// /app/api/seats/block/route.ts
import { MongoClient, ObjectId } from "mongodb";
const client = new MongoClient(process.env.DATABASE_URL as string);
export async function POST(req: Request) {
  try {
    const db = client.db();
    const { eventId, seatIds, userId } = await req.json();

    if (!eventId || !Array.isArray(seatIds) || !userId) {
      return Response.json({ message: "Invalid request" }, { status: 400 });
    }

    // 🔹 Check if any of these seats are already blocked by another user
    const existing = await db.collection("TempSeatBlocks").findOne({
      eventId,
      seatIds: { $in: seatIds },
      userId: { $ne: userId },
      expiresAt: { $gt: new Date() },
    });

    if (existing) {
      return Response.json({ message: "Some seats already blocked" }, { status: 400 });
    }

    // 🔹 Update (replace) seatIds and refresh expiry time
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 10 * 60 * 1000); // 10 mins expiry

    await db.collection("TempSeatBlocks").updateOne(
      { eventId, userId },
      {
        $set: {
          seatIds,        // ✅ replaces the entire array
          blockedAt: now, // ✅ always update
          expiresAt,      // ✅ always update
        },
      },
      { upsert: true } // create if not found
    );

   

    return Response.json({
      message: "Seats temporarily blocked",
      expiresAt,
    });
  } catch (error) {
    console.error("❌ POST /seats/block error:", error);
    return Response.json(
      { message: "Internal server error", error: String(error) },
      { status: 500 }
    );
  }
}



// /app/api/seats/blocked/route.ts


export async function GET(req: Request) {
  try {
    const db = client.db();

    

    // 🔹 Parse query parameters
    const { searchParams } = new URL(req.url);
    const eventId = searchParams.get("eventId");
    const userId = searchParams.get("userId");

    if (!eventId) {
      return Response.json({ message: "Missing eventId" }, { status: 400 });
    }

    // 🔹 Clean up manually any record older than 5 mins (optional safeguard)
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    await db.collection("TempSeatBlocks").deleteMany({
      blockedAt: { $lt: fiveMinutesAgo },
    });

    // 🔹 Fetch blocks for this event
    const record = await db
      .collection("TempSeatBlocks")
      .find({ eventId })
      .toArray();

    return Response.json({ record });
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
    const { eventId, userId } = await req.json();

    // 🔹 Validate required fields
    if (!eventId || !userId) {
      return Response.json({ message: "Invalid request" }, { status: 400 });
    }

    // 🔹 Delete the entire record for that user and event
    const result = await db.collection("TempSeatBlocks").deleteOne({
      eventId,
      userId,
    });

    if (result.deletedCount === 0) {
      return Response.json({ message: "No record found" }, { status: 404 });
    }

    return Response.json({
      message: "Temporary seat block record deleted successfully",
    });
  } catch (error) {
    console.error("❌ DELETE /seats/block error:", error);
    return Response.json(
      { message: "Internal server error", error: String(error) },
      { status: 500 }
    );
  }
}


