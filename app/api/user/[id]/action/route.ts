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
    const eventcollection = db.collection("Event");

    // Try to find the user’s action for that event
    const userAction = await collection.findOne({
      userId,
      eventId,
    });
    const eventDetails = await eventcollection.findOne({
      _id: new ObjectId(eventId),
    });

     if (!eventDetails) {
      return NextResponse.json(
        { message: "Event Not Found" },
        { status: 404 }
      );
    }

    if (!userAction) {
      return NextResponse.json(
        { message: "No action found for this user and event" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      event_id: userAction.eventId,
      user_id: userAction.userId,
      intrest: userAction.intrest,
      subscription: userAction.subscription,
      total_intrest: eventDetails.intrestcount,
      total_subscription: eventDetails.subscriptioncount,
      booked: userAction.booked,
    });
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
