import {
  eventPriority,
  getEventById,
  getEvents,
  ownerEventApprove,
  setEventPriority,
} from "@/lib/mongodb-direct";
import { NextRequest, NextResponse } from "next/server";

export async function PUT(
  req: Request,
  { params }: { params: { id: string; number: string } }
) {
  try {
    const { id, number } = params;
    const targetPriority = parseInt(number, 10);

    if (isNaN(targetPriority) || targetPriority < 1) {
      return NextResponse.json(
        { error: "Invalid priority number." },
        { status: 400 }
      );
    }

    const role = req.headers.get("user-role");
    if (role !== "OWNER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const result = await setEventPriority(id, targetPriority);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Error updating event priority:", error);
    return NextResponse.json(
      { error: "Failed to set event priority" },
      { status: 500 }
    );
  }
}