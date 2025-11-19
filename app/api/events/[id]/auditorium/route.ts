import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getEventById, getAuditoriumById, updateAuditorium } from "@/lib/mongodb-direct";

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  let aud;
  try {
    // Try MongoDB first
    try {
      const ev = await getEventById(params.id);
      // 1) Prefer event's custom auditorium snapshot if present
      if (ev && ev.auditorium) {
        const ea = ev.auditorium;
        return NextResponse.json({
          id: ea._id || ea.id || ev.auditoriumId,
          name: ea.name,
          layoutType: ea.layoutType,
          curved: ea.curved,
          rows: ea.rows,
          headerAlignments: ea.headerAlignments || [],
          columnOffsets: ea.columnOffsets || [0, 0, 0],
          alphabetPosition: ea.alphabetPosition || 'center',
          stagePosition: ea.stagePosition || { x: 0, y: 0 },
          seatLayoutPosition: ea.seatLayoutPosition || { x: 0, y: 0 },
          alphabetOffset: ea.alphabetOffset || { x: 0, y: 0 },
        });
      }

      // 2) Fallback to canonical auditorium by ID
      if (ev && ev.auditoriumId) {
        aud = await getAuditoriumById(ev.auditoriumId);
        if (aud) {
          return NextResponse.json({
            id: aud._id || aud.id,
            name: aud.name,
            layoutType: aud.layoutType,
            curved: aud.curved,
            rows: aud.rows,
            headerAlignments: aud.headerAlignments || [],
            columnOffsets: aud.columnOffsets || [0, 0, 0],
            alphabetPosition: aud.alphabetPosition || 'center',
            stagePosition: aud.stagePosition || { x: 0, y: 0 },
            seatLayoutPosition: aud.seatLayoutPosition || { x: 0, y: 0 },
            alphabetOffset: aud.alphabetOffset || { x: 0, y: 0 },
          });
        }
      }
    } catch {}

    // Fallback to Prisma
    const ev = await prisma.event.findUnique({ where: { id: params.id } });
    if (!ev)
      return NextResponse.json({ error: "Event not found" }, { status: 404 });

    // Prefer event-level auditorium JSON if present in Prisma model
    if ((ev as any).auditorium) {
      const ea: any = (ev as any).auditorium;
      return NextResponse.json({
        id: ea.id || ev.auditoriumId,
        name: ea.name,
        layoutType: ea.layoutType,
        curved: ea.curved,
        rows: ea.rows,
        headerAlignments: ea.headerAlignments || [],
        columnOffsets: ea.columnOffsets || [0, 0, 0],
        alphabetPosition: ea.alphabetPosition || 'center',
        stagePosition: ea.stagePosition || { x: 0, y: 0 },
        seatLayoutPosition: ea.seatLayoutPosition || { x: 0, y: 0 },
        alphabetOffset: ea.alphabetOffset || { x: 0, y: 0 },
      });
    }

    const aud1 = await prisma.auditorium.findUnique({
      where: { id: ev.auditoriumId },
    });
    if (!aud1)
      return NextResponse.json(
        { error: "Auditorium not found" },
        { status: 404 }
      );

    // Return the auditorium with rows as JSON
    return NextResponse.json({
      id: aud1.id,
      name: aud1.name,
      layoutType: aud1.layoutType,
      curved: aud1.curved,
      rows: aud1.rows, // This is already JSON
      headerAlignments: aud1.headerAlignments || [],
      columnOffsets: aud1.columnOffsets || [0, 0, 0],
      alphabetPosition: (aud1 as any).alphabetPosition || 'center',
      stagePosition: (aud1 as any).stagePosition || { x: 0, y: 0 },
      seatLayoutPosition: (aud1 as any).seatLayoutPosition || { x: 0, y: 0 },
      alphabetOffset: (aud1 as any).alphabetOffset || { x: 0, y: 0 },
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch auditorium" },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const eventId = params.id;
    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");

    // Authorization check - allow both ORGANISER and OWNER
    if (!["ORGANISER", "OWNER"].includes(current_userrole || "")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get the event to find the auditorium ID
    const event = await getEventById(eventId);
    if (!event || !event.auditoriumId) {
      return NextResponse.json({ error: "Event or auditorium not found" }, { status: 404 });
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
    };

    const result = await updateAuditorium(
      auditoriumData,
      current_userid,
      current_userrole,
      event.auditoriumId
    );

    return NextResponse.json({
      message: {
        status: "success",
        message: "Auditorium Updated Successfully.",
      },
      id: event.auditoriumId,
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
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to update auditorium", details: error?.message },
      { status: 500 }
    );
  }
}
