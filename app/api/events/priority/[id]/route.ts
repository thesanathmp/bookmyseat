import { eventPriority, getEventById, getEvents, ownerEventApprove } from "@/lib/mongodb-direct";
import { NextResponse } from "next/server";

export async function PUT(req: Request, { params }: { params: { id: string } }) {
    try {
        const { id } = params;
        const current_userid = req.headers.get("user-id");
        const current_userrole = req.headers.get("user-role");

        if (current_userrole != 'OWNER') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const isApprove = await getEventById(id);
        if (isApprove["isApproved"] == false) {
            return NextResponse.json({ message: "Unapproved Event. You can't set priority to this event." });
        }
        // Get events for this organiser
        const list = await eventPriority(id);

        return NextResponse.json(list);
    } catch (error) {
        return NextResponse.json({ error: 'Failed to approve the event' }, { status: 500 });
    }
}