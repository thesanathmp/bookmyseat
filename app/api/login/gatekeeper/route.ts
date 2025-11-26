import { NextResponse } from "next/server";
import { MongoClient } from "mongodb";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export async function POST(req: Request) {
  try {
    const { username, password } = await req.json();

    const usernameRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!usernameRegex.test(username)) {
      return NextResponse.json(
        {
          error:
            "Username must be at least 8 characters, include one uppercase, one lowercase, one number, and one special character.",
        },
        { status: 400 }
      );
    }

    const uri = process.env.DATABASE_URL!;
    const JWT_SECRET = process.env.JWT_SECRET!; // 🔐 make sure this exists in .env

    const client = new MongoClient(uri);
    await client.connect();
    const db = client.db();

    const gatekeeper = await db.collection("Gatekeeper").findOne({ username });

    if (!gatekeeper) {
      return NextResponse.json({ error: "Gatekeeper not found" }, { status: 404 });
    }

    const valid = await bcrypt.compare(password, gatekeeper.password);
    if (!valid) {
      return NextResponse.json({ error: "Invalid password" }, { status: 401 });
    }

    const hasActiveEvents = await db
      .collection("Event")
      .find({
        _id: { $in: gatekeeper.assignedEvents || [] },
        status: { $ne: "completed" },
      })
      .toArray();

    if (hasActiveEvents.length === 0) {
      return NextResponse.json(
        { error: "No active events assigned. Cannot log in." },
        { status: 403 }
      );
    }

    // 🔥 Generate JWT Token
    const token = jwt.sign(
      {
        id: gatekeeper._id,
        username: gatekeeper.username,
        role: "GATEKEEPER",
      },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    
    const response = NextResponse.json({
      message: "Gatekeeper login successful",
      userType: "GATEKEEPER",
      token, // return token in body as well
      gatekeeper: {
        id: gatekeeper._id,
        username: gatekeeper.username,
        assignedEvents: hasActiveEvents,
      },
    });

    

    return response;
  } catch (err: any) {
    console.error("❌ Gatekeeper login error:", err);
    return NextResponse.json(
      { error: "Login failed", details: err.message },
      { status: 500 }
    );
  }
}
