import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { comparePass, signToken } from "@/lib/auth";
import { MongoClient } from "mongodb";

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    const client = new MongoClient(process.env.DATABASE_URL as string);
    await client.connect();
    const db = client.db();
    const user = db.collection("User");
    // const customer = db.collection("Customer");

    // Input validation
    if (!email || !password) {
      return NextResponse.json(
        {
          error: "Email and password are required",
          code: "MISSING_CREDENTIALS",
        },
        { status: 400 }
      );
    }
    let loggedinuserdetails;

    const userdetails = await user.findOne({ email: email });

    // const customerdetails = await customer.findOne({ email: email });

    // console.log(customerdetails);

    if (!userdetails || !comparePass(password, userdetails.password)) {
      // if (
      //   !customerdetails ||
      //   !comparePass(password, customerdetails.password)
      // ) {
        return NextResponse.json(
          { error: "Invalid credentials", code: "INVALID_CREDENTIALS" },
          { status: 401 }
        );
      // }
    }

    if (userdetails) {
      loggedinuserdetails = userdetails;
    // } else if (customerdetails) {
    //   loggedinuserdetails = customerdetails;
    }
console.log(String(loggedinuserdetails["_id"]));
    // Generate tokens
    const tokenPayload = {
      id: String(loggedinuserdetails["_id"]),
      role: loggedinuserdetails.role,
    };
    const accessToken = signToken(tokenPayload);

    // Set secure httpOnly cookies
    const response = NextResponse.json({
      success: true,
      token: accessToken,

      user: {
        id: loggedinuserdetails.id,
        email: loggedinuserdetails.email,
        name: loggedinuserdetails.name,
        role: loggedinuserdetails.role,
        status: loggedinuserdetails.status,
        mobile: loggedinuserdetails.mobile,
        orgId: loggedinuserdetails.orgId,
        createdAt: loggedinuserdetails.createdAt,
      },
    });

    return response;
  } catch (error) {
    return NextResponse.json(
      { error: "Internal server error", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
