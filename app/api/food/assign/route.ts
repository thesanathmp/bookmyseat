import clientPromise from "@/lib/mongo_db";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { addFoodItemToEvents, createFoodItem, getEvents, getFoodItem, removeFoodItemFromEvents } from "@/lib/mongodb-direct";
import path from "path";
import { writeFile } from "fs/promises";

export async function POST(req: NextRequest) {
  try {
    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");

    if (!["OWNER","ORGANISER"].includes(current_userrole || "")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const data = await req.json();

    const {eventId,foodItemIds} =data;

    const result= await addFoodItemToEvents(foodItemIds,eventId);
    return NextResponse.json(
      {
        message: "Created Successfully!!",
        data: result,
      },
      { status: 200 }
    );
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


export async function DELETE(req: NextRequest) {
  try {
    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");

    if (!["OWNER","ORGANISER"].includes(current_userrole || "")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const data = await req.json();

    const {eventId,foodItemIds} =data;

    const result= await removeFoodItemFromEvents(foodItemIds,eventId);
    return NextResponse.json(
      {
        message: "Removed Successfully!!",
        data: result,
      },
      { status: 200 }
    );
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

