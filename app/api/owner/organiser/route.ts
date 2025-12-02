import clientPromise from "@/lib/mongo_db";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { Console } from "console";

export async function POST(req: NextRequest) {
  try {
    // Parse JSON body from the incoming POST request
    const { organiser } = await req.json();

    // Connect to MongoDB
    const client = await clientPromise;
    const db = client.db("bookmyseat");

    // Destructure fields from organiser object
    const { email, name, role, mobile, password,status } = organiser;

    // Validate required fields
    if (!email || !mobile || !name || !role || !password) {
      return NextResponse.json(
        { error: "Please fill all required fields." },
        { status: 400 } // Bad Request
      );
    }

    // Check if a user with same email or mobile already exists
    const user = await db.collection("User").findOne({
      $or: [{ email: organiser.email }, { mobile: organiser.mobile }],
    });

    // Hash the password before storing it in the database
    const hashedPassword = await bcrypt.hash(password, 12);

    // If user already exists, return a message
    if (user) {
      return NextResponse.json(
        {
          message: "User Already Exists",
        },
        { status: 200 }
      );
    } else if (!user) {
      // Count existing users to generate a simple unique orgId
      let count = await db.collection("User").countDocuments();

      const current_userid = req.headers.get("user-id");
      const current_userrole = req.headers.get("user-role");

      // Insert new organiser into the User collection
      const newuser = await db.collection("User").insertOne({
        name: name, // organiser's name
        email: email, // organiser's email
        password: hashedPassword, // hashed password
        mobile: mobile, // organiser's mobile
        role: "ORGANISER", // role set to ORGANISER
        status: status.toUpperCase(), // default status
        orgId: "org_organiser_" + count, // generate orgId based on count
        createdBy: {
          user_id: current_userid,
          user_role: current_userrole,
        },
        isDeleted:false,
        createdAt: new Date(), // current timestamp
      });

      // Return success response
      return NextResponse.json(
        {
          message: "Organiser Created Successfully!!",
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

export async function GET(req: NextRequest) {
  try {
    const client = await clientPromise;
    const db = client.db("bookmyseat");

    const { searchParams } = req.nextUrl;

    const q = searchParams.get("search");            // single search text
    const isActive = searchParams.get("isActive");

    // Base filter: only organisers
    const filter: any = { role: "ORGANISER" };

    // If search text exists, match any of the fields
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } },
        { mobile: { $regex: q, $options: "i" } }
      ];
    }

    // Status filter
    if (isActive !== null && isActive != "All") {
  if (isActive.toLowerCase() === "true") {
    filter.status = { $regex: "^active$", $options: "i" };  
  } else {
    filter.status = { $regex: "^inactive$", $options: "i" };
  }
}
console.log(filter);
    const users = await db.collection("User").find(filter).toArray();

    if (!users || users.length === 0) {
      return NextResponse.json(
       
        {users},
        { status: 200 }
      );
    }

    return NextResponse.json({ users }, { status: 200 });

  } catch (error) {
    return NextResponse.json(
      { error: String(error) },
      { status: 500 }
    );
  }
}

