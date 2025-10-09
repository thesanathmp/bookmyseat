import { listBookingsByEventId } from "@/lib/mongodb-direct";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: { mobilenumber: string } }
) {
  try {
    const mobilenumber = params.mobilenumber;

    // Get all bookings for this event using MongoDB
    const bookings = await listBookingsByEventId(mobilenumber, "mobile");

    return NextResponse.json(bookings);
  } catch (error) {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
