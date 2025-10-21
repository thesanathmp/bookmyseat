import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createEvent,
  deleteEvent,
  getEventById,
  getEvents,
  softDeleteEvent,
  updateEvent,
} from "@/lib/mongodb-direct";
import { MongoClient, ObjectId } from "mongodb";
import path from "path";
import { unlink, writeFile } from "fs/promises";

const dbUrl = process.env.DATABASE_URL as string;
if (!dbUrl) {
  throw new Error("DATABASE_URL is required");
}
const client = new MongoClient(dbUrl);

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");

    // Get events for this organiser
    const list = await getEvents(id);

    return NextResponse.json(list);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch events" },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;
    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");

    // Authorization check
    if (!["ORGANISER", "OWNER"].includes(current_userrole || "")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();

    const name = formData.get("name")?.toString();
    const date = formData.get("date")?.toString();
    const auditoriumId = formData.get("auditoriumId")?.toString();
    const auditoriumString = formData.get("auditorium")?.toString();
    const auditorium = auditoriumString ? JSON.parse(auditoriumString) : null;
    const description = formData.get("description")?.toString() || "";
    const subscription = formData.get("subscription");
    const foodItem = formData.get("foodItem");
    const locationUrl = formData.get("locationUrl")?.toString();
    const file = formData.get("image") as File | null;


    if (!name || !date || !auditoriumId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    //  Get existing event for old image cleanup
    const existingEvent = await getEventById(id);
    let imagePath = existingEvent?.image || null;

    //  Handle new image upload
    if (file) {
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const ext = path.extname(file.name) || ".png";
      const fileName = `${Date.now()}_event_poster${ext}`;
      const uploadDir = path.join(process.cwd(), "public", "uploads", "events");

      const newImagePath = path.join(uploadDir, fileName);
      await writeFile(newImagePath, buffer);
      imagePath = `/uploads/events/${fileName}`;

      //  Delete old image safely
      if (existingEvent?.image) {
        try {
          const oldImagePath = path.join(
            process.cwd(),
            "public",
            existingEvent.image
          );
          await unlink(oldImagePath);
        } catch (err) {
          console.warn(" Could not delete old image:", err);
        }
      }
    }

    //  Updated data
    const eventData = {
      name,
      date: new Date(date),
      auditoriumId,
      auditorium,
      image: imagePath,
      subscription,
      foodItem,
      description,
      locationUrl,
      createdBy: {
        user_id: current_userid,
        user_role: current_userrole,
      },
      updatedAt: new Date(),
    };


    //  Update DB
    const result = await updateEvent(eventData, id);

    return NextResponse.json({
      id,
      ...eventData,
      
    });
  } catch (error: any) {
    console.error(" Error updating event:", error);
    return NextResponse.json(
      { error: "Failed to update event", details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");
    if (current_userrole != "ORGANISER" && current_userrole != "OWNER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get event to check ownership
    const event = await getEventById(params.id);
    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    // Perform soft delete
    const result = await deleteEvent(params.id);
    const details= await getEventById(params.id);
    if (details) {
      return NextResponse.json({ error: "Event Not Deleted." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: "Event Deleted Successfully.",
    });
  } catch (e: any) {
    return NextResponse.json(
      { error: "Failed to delete event", message: e?.message },
      { status: 500 }
    );
  }
}
