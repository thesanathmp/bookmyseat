import { MongoClient } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest) {
  const client = new MongoClient(process.env.DATABASE_URL as string);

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

    const { name, email, mobile, password } = body;

    if (!name || !email || !mobile || !password) {
      return NextResponse.json(
        { error: "All fields (name, email, mobile, password) are required" },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db();
    const collection = db.collection("Customer");

    const existing = await collection.findOne({
      $or: [{ email }, { mobile }],
    });

    if (existing) {
      return NextResponse.json({
        message: "Customer already exists",
        customer: existing,
        created: false,
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userCount = await collection.countDocuments({ role: "USER" });
    const orgId = `org_user_${userCount + 1}`;

    const newCustomer = {
      name,
      email,
      mobile,
      password: hashedPassword,
      role: "USER",
      status: "ACTIVE",
      orgId,
      createdAt: new Date(),
    };

    const result = await collection.insertOne(newCustomer);

    return NextResponse.json({
      message: "Customer created successfully",
      created: true,
      customer: { ...newCustomer, _id: result.insertedId },
    });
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
