import { MongoClient, ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const client = new MongoClient(process.env.DATABASE_URL as string);

  try {
    const userId = params.id;
    await client.connect();
    const db = client.db();
    const events = db.collection("Event");
    const users = db.collection("User");

    // Fetch all events first (organisers stored inconsistently)
    const allEvents = await events.find().toArray();

    const filtered = allEvents.filter(ev => {
      let organisers: any[] = [];
      if (Array.isArray(ev.organisers)) organisers = ev.organisers;
      else if (typeof ev.organisers === "string") {
        try {
          organisers = JSON.parse(ev.organisers.replace(/'/g, '"'));
        } catch {
          organisers = [];
        }
      }
      return organisers.includes(userId)|| ev.createdBy.user_id==userId;
    });

    const profile = await users.findOne({ _id: new ObjectId(userId) });

    if (!filtered.length) {
      return NextResponse.json(
        {organiser:profile, events: [],message:"No events found for this organiser" },
        { status: 200 }
      );
    }

    return NextResponse.json({ organiser: profile, events: filtered });
  } catch (error: any) {
    console.error("Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch organiser events", details: error.message },
      { status: 500 }
    );
  } 
}
