import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getEventById, getAuditoriumById } from "@/lib/mongodb-direct";

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  let aud;
  try {
    // Try MongoDB first
    try {
      const ev = await getEventById(params.id);
      if (ev && ev.auditoriumId) {
         aud = await getAuditoriumById(ev.auditoriumId);
        if (aud) {
          return NextResponse.json({
            id: aud._id || aud.id,
            name: aud.name,
            layoutType: aud.layoutType,
            curved: aud.curved,
            rows: aud.rows, // This is already JSON
            headerAlignments: aud.headerAlignments || [],
            columnOffsets: aud.columnOffsets || [0, 0, 0],
          });
        }
      }
    } catch {}

    // Fallback to Prisma
    const ev = await prisma.event.findUnique({ where: { id: params.id } });
    if (!ev)
      return NextResponse.json({ error: "Event not found" }, { status: 404 });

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
      columnOffsets: aud.columnOffsets || [0, 0, 0],
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch auditorium" },
      { status: 500 }
    );
  }
}
