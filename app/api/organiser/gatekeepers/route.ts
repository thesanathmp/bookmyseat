import { NextRequest, NextResponse } from "next/server";
import { MongoClient, ObjectId } from "mongodb";
import bcrypt from "bcryptjs";

export async function POST(req: Request) {
  try {

    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");
    const uri = process.env.DATABASE_URL;
    if (!uri) throw new Error("DATABASE_URL missing in .env.local");

    const client = new MongoClient(uri);
    await client.connect();
    const db = client.db();

    const body = await req.json();
    const {
      username,
      password,
      isUniversal = false,
      assignedEvents = [],
     
    } = body;

    // 🧩 Validate fields
    const usernameRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!usernameRegex.test(username)) {
      return NextResponse.json(
        {
          error:
            "Username must have at least 8 chars, one uppercase, one lowercase, one number, one special character.",
        },
        { status: 400 }
      );
    }

    if (!password || password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters long." },
        { status: 400 }
      );
    }

   

    // 🧮 Check if username already exists
    const existing = await db.collection("Gatekeeper").findOne({ username });
    if (existing) {
      return NextResponse.json(
        { error: "Gatekeeper username already exists." },
        { status: 409 }
      );
    }

    // 🔐 Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    let isActive = false;
    let validatedEvents: ObjectId[] = [];

    // ✅ If universal → no event validation
    if (isUniversal) {
      isActive = true;
    } else if (Array.isArray(assignedEvents) && assignedEvents.length > 0) {
      const eventObjectIds = assignedEvents.map((id: string) => new ObjectId(id));
      const events = await db
        .collection("Event")
        .find({ _id: { $in: eventObjectIds } })
        .toArray();

      if (events.length !== assignedEvents.length) {
        return NextResponse.json(
          { error: "One or more assigned events do not exist." },
          { status: 400 }
        );
      }

      // Check bookingtype
      const hasBooking = events.some((ev) => ev.bookingtype === "booking");
      isActive = hasBooking;
      validatedEvents = eventObjectIds;
    }

    // 🧾 Insert gatekeeper
    const result = await db.collection("Gatekeeper").insertOne({
      username,
      password: hashedPassword,
      isUniversal,
      assignedEvents: validatedEvents,
      createdBy:{
    "user_id": current_userid,
    "user_role": current_userrole
  },
      active: isActive,
      createdAt: new Date(),
    });

    await client.close();

    return NextResponse.json(
      {
        message: "✅ Gatekeeper registered successfully",
        id: result.insertedId,
        active: isActive,
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error("❌ Gatekeeper registration error:", err);
    return NextResponse.json(
      { error: "Failed to register gatekeeper", details: err.message },
      { status: 500 }
    );
  }
}



export async function GET(req: NextRequest) {
  try {
    // Connect to MongoDB
     const uri = process.env.DATABASE_URL;
    if (!uri) throw new Error("DATABASE_URL missing in .env.local");
    const client = new MongoClient(uri);
    const db = client.db("bookmyseat");

    const { searchParams } = req.nextUrl;

    const q = searchParams.get("search");            // single search text
    const isActive = searchParams.get("isActive");

    // Base filter: only organisers
    const filter: any = {  };

    // If search text exists, match any of the fields
    if (q) {
      filter.$or = [
        { username: { $regex: q, $options: "i" } },
       
      ];
    }

    // Status filter
    if (isActive !== null && isActive != "All") {
  if (isActive.toLowerCase() === "true") {
    filter.active = true;  
  } else {
    filter.active = false;
  }
}
console.log(filter);
 

    // Check if a user with same email or mobile already exists
    const user = await db
      .collection("Gatekeeper")
      .find(filter)
      .toArray();

    // If user already exists, return a message
    if (!user) {
      return NextResponse.json(
        {
          message: "No User Found.",
        },
        { status: 200 }
      );
    } else if (user) {
      // Return success response
      return NextResponse.json(
        {
          user,
        },
        { status: 200 }
      );
    }
  } catch (error) {
    // Catch any server errors and return 500 response
    return NextResponse.json(
      {
        error: String(error),
      },
      { status: 500 }
    );
  }
}


