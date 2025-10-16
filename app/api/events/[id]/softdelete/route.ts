import { getEventById, softDeleteEvent } from "@/lib/mongodb-direct";
import { NextResponse } from "next/server";

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");
    if (current_userrole != "ORGANISER" && current_userrole != "OWNER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get event to check ownership
    const event = await getEventById(params.id);
    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    // Perform soft delete
    const result = await softDeleteEvent(params.id);
    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: "Event Deleted Successfully.",
    });
  } catch (e: any) {
    return NextResponse.json(
      { error: "Failed to delete event", message: e?.message },
      { status: 500 }
    );
  }
}