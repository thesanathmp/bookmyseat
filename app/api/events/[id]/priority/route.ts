import { assignLastPriority, getEventById, getEvents, removeEventPriority } from "@/lib/mongodb-direct";
import { NextResponse } from "next/server";



export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const role = req.headers.get("user-role");

    if (role !== "OWNER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const result = await removeEventPriority(id);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Error removing event priority:", error);
    return NextResponse.json(
      { error: error.message || "Failed to remove priority" },
      { status: 500 }
    );
  }
}





export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const role = req.headers.get("user-role");

    if (role !== "OWNER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const event = await getEventById(id);
    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    if (!event.isApproved) {
      return NextResponse.json({
        message: "Unapproved event. Cannot set priority.",
      });
    }

    const result = await assignLastPriority(id, event);

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error assigning priority:", error);
    return NextResponse.json(
      { error: "Failed to assign event priority" },
      { status: 500 }
    );
  }
}