import clientPromise from "@/lib/mongo_db";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createFoodItem, getDashboardDetails, getEvents, getFoodItem } from "@/lib/mongodb-direct";
import path from "path";
import { writeFile } from "fs/promises";

export async function GET(req: Request) {
  try {
    // const { id} =params;
    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");

    // Get events for this organiser
    const list = await getDashboardDetails();
    

    return NextResponse.json(list);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch events" },
      { status: 500 }
    );
  }
}
