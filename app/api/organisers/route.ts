import { NextResponse } from "next/server";
import { getOrganisers } from "@/lib/mongodb-direct";

export async function GET(req: Request) {
  try {
    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");

    // Only owners can get the list of organisers for assignment
    if (current_userrole !== "OWNER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const organisers = await getOrganisers();
    
    return NextResponse.json(organisers);
  } catch (error) {
    console.error("Error fetching organisers:", error);
    return NextResponse.json(
      { error: "Failed to fetch organisers" },
      { status: 500 }
    );
  }
}
