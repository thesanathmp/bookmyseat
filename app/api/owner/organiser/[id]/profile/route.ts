import { saveOrganiserDetails } from "@/lib/mongodb-direct";
import { MongoClient, ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const client = new MongoClient(process.env.DATABASE_URL as string);

  try {
    const Id = params.id;
    await client.connect();
    const db = client.db();
    const events = db.collection("Event");
    const users = db.collection("User");
    const org_details = db.collection("OrganiserDetails");

    // Fetch all events first (organisers stored inconsistently)
    const allEvents = await events.find().toArray();

    const filtered = allEvents.filter((ev) => {
      let organisers: any[] = [];
      if (Array.isArray(ev.organisers)) organisers = ev.organisers;
      else if (typeof ev.organisers === "string") {
        try {
          organisers = JSON.parse(ev.organisers.replace(/'/g, '"'));
        } catch {
          organisers = [];
        }
      }
      return organisers.includes(Id) || ev.createdBy.user_id == Id;
    });

    const profile = await users.findOne({ _id: new ObjectId(Id) });
    const fulldetails = await org_details
      .find({ organiserId: new ObjectId(Id) })
      .toArray();

    if (!filtered.length) {
      return NextResponse.json(
        {
          organiser: profile,
          details: fulldetails,
          events: [],
          message: "No events found for this organiser",
        },
        { status: 200 }
      );
    }

    return NextResponse.json({
      organiser: profile,
      details: fulldetails,
      events: filtered,
    });
  } catch (error: any) {
    console.error("Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch organiser events", details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    console.log("ORGANISER_ID", id);
    const contentType = req.headers.get("content-type") || "";
    let bankdata: any = {};
    let personaldata: any = {};
    let files: { panCard?: File | null; cancelledCheque?: File[] } = {};

    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");

    if (!["ORGANISER", "USER"].includes(current_userrole || "")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const jsonData = formData.get("bankdata");
      bankdata = jsonData ? JSON.parse(jsonData.toString()) : {};

      const personaldatajson = formData.get("personaldata");
      personaldata = personaldatajson
        ? JSON.parse(personaldatajson.toString())
        : {};

      files.panCard = formData.get("panCard") as File | null;
      files.cancelledCheque = formData.getAll("cancelledCheque") as File[];
    }

    const result = await saveOrganiserDetails(
      id,
      bankdata,
      files,
      personaldata
    );
    return NextResponse.json({
      message: "Organiser details saved successfully",
      data: result,
    });
  } catch (error: any) {
    console.error("Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to save details" },
      { status: 400 }
    );
  }
}
