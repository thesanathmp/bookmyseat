import { getEvents, ownerEventApprove } from "@/lib/mongodb-direct";
import { NextResponse } from "next/server";

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const data= await req.json();
    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");

    const { isApprove, feedback}= data;

    if (current_userrole != "OWNER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }


    // Get events for this organiser
    const list = await ownerEventApprove(id,isApprove,feedback,current_userid);

    return NextResponse.json(list);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to approve the event" },
      { status: 500 }
    );
  }
}
