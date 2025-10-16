import { MongoClient, ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const client = new MongoClient(process.env.DATABASE_URL as string);

  try {
    const userId = params.id;
    const url = new URL(req.url);
    const eventId = url.searchParams.get("eventId");

    if (!eventId) {
      return NextResponse.json(
        { error: "Missing eventId query parameter" },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db();
    const collection = db.collection("UserAction");

    // Try to find the user’s action for that event
    const userAction = await collection.findOne({
      userId,
      eventId,
    });

    if (!userAction) {
      return NextResponse.json(
        { message: "No action found for this user and event" },
        { status: 404 }
      );
    }

    return NextResponse.json({ userAction });
  } catch (error: any) {
    console.error("Error fetching user action:", error);
    return NextResponse.json(
      { error: "Failed to fetch user action", details: error.message },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}
