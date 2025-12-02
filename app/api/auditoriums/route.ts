import { NextResponse } from "next/server";
import { verify } from "@/lib/verifytoken";
// import { prisma } from '@/lib/prisma';
import {
  createAuditorium as mongoCreateAuditorium,
  getAuditoriums as mongoGetAuditoriums,
} from "@/lib/mongodb-direct";

export async function POST(req: Request) {
  try {
    const current_userrole = req.headers.get("user-role");
    const current_userid = req.headers.get("user-id");
    if (current_userrole != "OWNER") {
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

    const result = await mongoCreateAuditorium(
      auditoriumData,
      current_userid,
      current_userrole
    );

    return NextResponse.json({
      message: {
        status: "success",
        message: "Auditorium Created Successfully.",
      },
      id: result.insertedId,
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
      isDeleted:false
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to create auditorium", details: error?.message },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    const { search } = Object.fromEntries(new URL(req.url).searchParams);

    const auditoriums = await mongoGetAuditoriums(search);
    return NextResponse.json(auditoriums || []);
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to fetch auditoriums" },
      { status: 500 }
    );
  }
}

