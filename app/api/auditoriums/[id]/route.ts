import { NextResponse } from "next/server";
import {
  getAuditoriumById as mongoGetAuditoriumsbyId,
  updateAuditorium as mongoUpdateAuditorium,
  deleteAuditorium as mongoDeleteAuditorium,
} from "@/lib/mongodb-direct";

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    // Single-tenant: return all auditoriums regardless of orgId
    const auditoriums = await mongoGetAuditoriumsbyId(id);
    return NextResponse.json(auditoriums || []);
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to fetch auditoriums" },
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
    const current_userrole = req.headers.get("user-role");
    const current_userid = req.headers.get("user-id");
    if (current_userrole != "OWNER"&& current_userrole!="ORGANISER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      name,
      rows,
      layoutType,
      curved,
      priceCategories,
      headerAlignments,
      columnOffsets,
      alphabetPosition,
      stagePosition,
      seatLayoutPosition,
      alphabetOffset,
    } = body;

    if (!name || !rows || !Array.isArray(rows)) {
      return NextResponse.json(
        {
          error: "Invalid data: name and rows are required",
          received: { name: !!name, rows: Array.isArray(rows) },
        },
        { status: 400 }
      );
    }

    const auditoriumData = {
      name,
      layoutType: layoutType || "sectioned",
      curved: layoutType === "sectioned" ? true : !!curved,
      rows,
      priceCategories: (priceCategories || []).map((cat: any) => ({
        name: cat.name,
        price: cat.price,
      })),
      headerAlignments: headerAlignments || [],
      columnOffsets: columnOffsets || [0, 0, 0],
      alphabetPosition: alphabetPosition || "center",
      stagePosition: stagePosition || { x: 0, y: 0 },
      seatLayoutPosition: seatLayoutPosition || { x: 0, y: 0 },
      alphabetOffset: alphabetOffset || { x: 0, y: 0 },
    };

    const result = await mongoUpdateAuditorium(
      auditoriumData,
      current_userid,
      current_userrole,
      id
    );

    return NextResponse.json({
      message: {
        status: "success",
        message: "Auditorium Updated Successfully.",
      },
      id: id,
      name: auditoriumData.name,
      createdBy: {
        user_id: current_userid,
        user_role: current_userrole,
      },
      layoutType: auditoriumData.layoutType,
      curved: auditoriumData.curved,
      rows: auditoriumData.rows,
      priceCategories: auditoriumData.priceCategories,
      headerAlignments: auditoriumData.headerAlignments,
      columnOffsets: auditoriumData.columnOffsets,
      alphabetPosition: auditoriumData.alphabetPosition,
      stagePosition: auditoriumData.stagePosition,
      seatLayoutPosition: auditoriumData.seatLayoutPosition,
      alphabetOffset: auditoriumData.alphabetOffset,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to create auditorium", details: error?.message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    // Single-tenant: return all auditoriums regardless of orgId
    const auditoriums = await mongoDeleteAuditorium(id);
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
