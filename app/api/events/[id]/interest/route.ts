import {
  getEventById,
  getLikesCount,
  newLike,
  unLike,
} from "@/lib/mongodb-direct";
import { unlink } from "fs";
import { NextResponse } from "next/server";

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const event = await getEventById(id);
    if (!event) {
      return NextResponse.json({ error: "Event Not Found" }, { status: 404 });
    }
    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");

    // Get events for this organiser
    const list = await getLikesCount(id);

    return NextResponse.json(list);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch intrests" },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const event = await getEventById(id);
    if (!event) {
      return NextResponse.json({ error: "Event Not Found" }, { status: 404 });
    }
    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");

    // Get events for this organiser
    const result = await newLike(id,current_userid);

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create intrests" },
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
    const event = await getEventById(id);
    if (!event) {
      return NextResponse.json({ error: "Event Not Found" }, { status: 404 });
    }
    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");

    const result = await unLike(id,current_userid);

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to update intrests" },
      { status: 500 }
    );
  }
}
