import { NextResponse } from "next/server";
// import { prisma } from '@/lib/prisma';
import {
  createBooking as mongoCreateBooking,
  checkExistingBookings,
  listRecentBookings,
  getEventById,
  getBlockedSeats,
  listSeatGroupsByEventId,
} from "@/lib/mongodb-direct";
import { MongoClient } from "mongodb";

// Force dynamic rendering
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const items = await listRecentBookings("");
    return NextResponse.json(items);
  } catch (error: any) {
    return NextResponse.json(
      {
        error: "Failed to list bookings",
        message: error?.message || "Unknown error",
      },
      { status: 500 }
    );
  }
}
