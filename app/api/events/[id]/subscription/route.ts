import {
  getEventById,
  getSubscriptionCount,
  newSubscription,
  unSubscription,
} from "@/lib/mongodb-direct";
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
    const list = await getSubscriptionCount(id);

    return NextResponse.json(list);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch subscription" },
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

    console.log("sub");
    console.log(current_userid);

    // Get events for this organiser
    const result = await newSubscription(id,current_userid);

    // console.log(result);

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create subscription" },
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

    // Get events for this organiser
    const result = await unSubscription(id,current_userid);

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to update subscription" },
      { status: 500 }
    );
  }
}
