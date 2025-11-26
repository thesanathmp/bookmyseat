import { NextRequest, NextResponse } from "next/server";
import { MongoClient, ObjectId } from "mongodb";
import jwt from "jsonwebtoken";

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get("Authorization")?.replace("Bearer ", "");
    if (!token) {
      return NextResponse.json({ error: "Missing authentication token" }, { status: 401 });
    }

    const JWT_SECRET = process.env.JWT_SECRET!;
    const decoded: any = jwt.verify(token, JWT_SECRET);

    // Only gatekeepers allowed
    if (decoded.role?.toLowerCase() !== "gatekeeper") {
      return NextResponse.json({ error: "Unauthorized role" }, { status: 403 });
    }

    const gatekeeperId = decoded.id;
    const uri = process.env.DATABASE_URL!;
    const client = new MongoClient(uri);
    await client.connect();
    const db = client.db();

    // Fetch gatekeeper
    const gatekeeper = await db
      .collection("Gatekeeper")
      .findOne({ _id: new ObjectId(gatekeeperId) });

    if (!gatekeeper) {
      return NextResponse.json({ error: "Gatekeeper not found" }, { status: 404 });
    }

    const assignedEventIds = gatekeeper.assignedEvents || [];
    if (assignedEventIds.length === 0) {
      return NextResponse.json({ events: [] }, { status: 200 });
    }

    // Fetch event details
    const events = await db
      .collection("Event")
      .find({
        _id: { $in: assignedEventIds.map((id: any) => new ObjectId(id)) },
      })
      
      .toArray();

    return NextResponse.json(
      {
        message: "Assigned events fetched successfully",
        gatekeeper: { id: gatekeeper._id, username: gatekeeper.username },
        events,
      },
      { status: 200 }
    );
  } catch (err: any) {
    console.error("❌ Get assigned events error:", err);
    return NextResponse.json(
      { error: "Failed to fetch events", details: err.message },
      { status: 500 }
    );
  }
}
