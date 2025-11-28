import clientPromise from "@/lib/mongo_db";
import { useRouter } from "next/router";
import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import bcrypt from "bcryptjs";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    // Connect to MongoDB
    const client = await clientPromise;
    const db = client.db("bookmyseat");

    // Check if a user with same role and id already exists
    const user = await db.collection("Gatekeeper").findOne( { _id: new ObjectId(id.toString()) });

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

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    // Connect to MongoDB
    const client = await clientPromise;
    const db = client.db("bookmyseat");

    // Check if a user with same role and id already exists
    const user = await db.collection("User").findOneAndDelete({
      $and: [{ role: "GATEKEEPER" }, { _id: new ObjectId(id.toString()) }],
    });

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
          message: "Gatekeeper Deleted Successfully.",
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

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params;
    const gatekeeper = await req.json();
const { username, password, isUniversal, assignedEvents } = gatekeeper;


    // Proper validation
    if (
      !username ||
      !password ||
      isUniversal === undefined ||
      !Array.isArray(assignedEvents)
    ) {
      return NextResponse.json(
        { error: "Please fill all required fields." },
        { status: 400 }
      );
    }

    // DB connection
    const client = await clientPromise;
    const db = client.db("bookmyseat");

    // Find user only by ID
    const user = await db.collection("Gatekeeper").findOne({
      _id: new ObjectId(id),
    });

    if (!user) {
      return NextResponse.json(
        { message: "Gatekeeper Not Found." },
        { status: 404 }
      );
    }

    // Hash password only if changed
    let hashedPassword = user.password;
    const isPasswordUpdated = password !== user.password;

    if (isPasswordUpdated) {
      hashedPassword = await bcrypt.hash(password, 12);
    }

    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");

    await db.collection("Gatekeeper").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          username,
          password: hashedPassword,
          isUniversal,
          assignedEvents,
          createdBy: {
            user_id: current_userid,
            user_role: current_userrole,
          },
          createdAt: user.createdAt,
          updatedAt: new Date(),
        },
      }
    );

    return NextResponse.json({ message: "Gatekeeper Updated Successfully!!" }, { status: 200 });

  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

