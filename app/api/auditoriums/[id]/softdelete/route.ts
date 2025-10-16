import { NextResponse } from "next/server";
import {
  
  softdeleteAuditorium as mongoSoftDeleteAuditorium,
} from "@/lib/mongodb-direct";

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    // Single-tenant: return all auditoriums regardless of orgId
    const auditoriums = await mongoSoftDeleteAuditorium(id);
    if (!auditoriums) {
      return NextResponse.json({
        message: "Auditorium Not Found For This Id.",
      });
    }
    return NextResponse.json({
      message: "Auditorium Deleted Successfully.",
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to fetch auditoriums" },
      { status: 500 }
    );
  }
}


