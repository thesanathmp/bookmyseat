import { getEvents } from "@/lib/mongodb-direct";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
    try {
        // const { id} =params;
        const current_userid = req.headers.get("user-id");
        const current_userrole = req.headers.get("user-role");

        if (current_userrole != 'OWNER') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        // Get events for this organiser
        const list = await getEvents("approve");



        return NextResponse.json(list);
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch events' }, { status: 500 });
    }
}