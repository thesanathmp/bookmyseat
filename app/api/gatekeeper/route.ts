import { getGatekeeperEventsByIds } from "@/lib/mongodb-direct";
import { NextResponse } from "next/server";

export async function GET(req) {
  const searchParams = req.nextUrl.searchParams;
  const ids = searchParams.get("ids");

  const events = await getGatekeeperEventsByIds(ids);

  return NextResponse.json(events, { status: 200 });
}
