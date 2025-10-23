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
      return organisers.includes(Id)|| ev.createdBy.user_id==Id;
    });

    const profile = await users.findOne({ _id: new ObjectId(Id) });
    const fulldetails = await org_details.find({ userId: new ObjectId(Id) }).toArray();

    if (!filtered.length) {
      return NextResponse.json(
        {organiser:profile,details:fulldetails, events: [],message:"No events found for this organiser" },
        { status: 200 }
      );
    }

    return NextResponse.json({ organiser: profile,details:fulldetails, events: filtered });
  } catch (error: any) {
    console.error("Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch organiser events", details: error.message },
      { status: 500 }
    );
  } 
}


export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const { id } = params;
    const contentType = req.headers.get("content-type") || "";
    let body: any = {};
    let files: { panCard?: File | null; cancelledCheque?: File[] } = {};

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const jsonData = formData.get("data");
      body = jsonData ? JSON.parse(jsonData.toString()) : {};

      files.panCard = formData.get("panCard") as File | null;
      files.cancelledCheque = formData.getAll("cancelledCheque") as File[];
    } else {
      body = await req.json();
    }

    const result = await saveOrganiserDetails(id, body, files);
    return NextResponse.json({
      message: "Organiser details saved successfully",
      data: result,
    });
  } catch (error: any) {
    console.error("Error:", error);
    return NextResponse.json({ error: error.message || "Failed to save details" }, { status: 400 });
  }
}

