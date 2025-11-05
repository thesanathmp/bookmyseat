import { MongoClient, ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";

export async function PUT(req: NextRequest) {
  const client = new MongoClient(process.env.DATABASE_URL as string);
  const current_userid = req.headers.get("user-id");
  const current_userrole = req.headers.get("user-role");
  try {
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid or empty JSON body" },
        { status: 400 }
      );
    }

    const {
      id,
      name,
      email,
      mobile,
      password,
      newemail,
      newmobile,
      newpassword,
    } = body;

    if (
      !id ||
      !name ||
      !email ||
      !mobile ||
      !password ||
      !newemail ||
      !newmobile ||
      !newpassword
    ) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db();
    const collection = db.collection("User");

    const existing = await collection.findOne({
      _id: new ObjectId(id),
    });

    if (existing) {
      const hashedPassword = await bcrypt.hash(newpassword, 10);
      const userCount = await collection.countDocuments({ role: "USER" });
      // const orgId = `org_user_${userCount + 1}`;

      const updateCustomer = {
        name,
        newemail,
        newmobile,
        password: hashedPassword,
        createdAt: new Date(),
      };

      const result = await collection.updateOne(
        { _id: new ObjectId(id) },
        {
          $set: {
            name: name,
            email: newemail,
            mobile: newmobile,
            password: hashedPassword,
          },
        }
      );
      return NextResponse.json({
        message: "User updated successfully!!",
        updated: result,
      });
    } else {
      return NextResponse.json({
        message: "User Not Found",
      });
    }
  } catch (error: any) {
    console.error("Error creating customer:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create customer" },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}


export async function PATCH(req: NextRequest) {
  const client = new MongoClient(process.env.DATABASE_URL as string);
  const current_userid = req.headers.get("user-id");
  const current_userrole = req.headers.get("user-role");
  try {
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid or empty JSON body" },
        { status: 400 }
      );
    }

    const {
      id,
      location
    } = body;

    if (
     !location
    ) {
      return NextResponse.json(
        { error: "location is required" },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db();
    const collection = db.collection("User");

    const existing = await collection.findOne({
      _id: new ObjectId(id),
    });

    if (existing) {
      

      

      const result = await collection.updateOne(
        { _id: new ObjectId(id) },
        {
          $set: {
           location:location
          },
        }
      );
      return NextResponse.json({
        message: "User updated successfully!!",
        updated: result,
      });
    } else {
      return NextResponse.json({
        message: "User Not Found",
      });
    }
  } catch (error: any) {
    console.error("Error creating customer:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create customer" },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}
