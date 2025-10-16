import { deleteBookingByBookingId, softdeleteBookingByBookingId } from "@/lib/mongodb-direct";
import { NextResponse } from "next/server";

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");

    if (!["ORGANISER", "OWNER", "USER"].includes(current_userrole || "")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const result = await softdeleteBookingByBookingId(id);

    return NextResponse.json({ ok: true, deleted: result });
  } catch (error: any) {
    return NextResponse.json(
      {
        error: "Failed to delete booking",
        message: error?.message || "Unknown error",
      },
      { status: 500 }
    );
  }
}