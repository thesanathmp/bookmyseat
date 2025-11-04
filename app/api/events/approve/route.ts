import { getEvents } from "@/lib/mongodb-direct";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  try {
    // const { id} =params;
    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");

    // if (current_userrole == "OWNER" &&) {
    //   return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    // }
   const url = new URL(req.url);
    const search = url.searchParams.get("search") || "";
    const approved = url.searchParams.get("approved");
    const priority = url.searchParams.get("priority");
    const startDate = url.searchParams.get("startDate");
    const endDate = url.searchParams.get("endDate");
    const userid = url.searchParams.get("user_id");
    const userrole = req.headers.get("user_role");

    let list;

    console.log(userid);
      list = await getEvents(userid, {
      search,
      approved,
      priority,
      startDate,
      endDate,
    });

    return NextResponse.json(list);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch events" },
      { status: 500 }
    );
  }
}
