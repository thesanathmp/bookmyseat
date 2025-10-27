import { NextResponse } from "next/server";
import { verify } from "@/lib/verifytoken";
import {
  getEvents,
  createEvent,
  getAuditoriumById,
} from "@/lib/mongodb-direct";
import path from "path";
import { writeFile } from "fs/promises";
import sharp from "sharp";

// Force dynamic rendering
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {

    const url = new URL(req.url);
    const search = url.searchParams.get("search") || "";
    const approved = url.searchParams.get("approved");
    const priority = url.searchParams.get("priority");
    const startDate = url.searchParams.get("startDate");
    const endDate = url.searchParams.get("endDate");
    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");

    let list;

    if (current_userrole === "ORGANISER") {
      // For organisers, get only their events
      list = await getEvents("organiser", current_userid, {
      search,
      approved,
      priority,
      startDate,
      endDate,
    });
    } else if (current_userrole === "OWNER") {
      // For owners, get all events (for approval)
      list = await getEvents("null",null, {
      search,
      approved,
      priority,
      startDate,
      endDate,
    });
    } else {
      // For other users, get approved events only
      list = await getEvents("approved",null, {
      search,
      approved,
      priority,
      startDate,
      endDate,
    });
    }

    return NextResponse.json(list);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch events", errormessage: error },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");

    if (!["ORGANISER", "OWNER"].includes(current_userrole || "")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    async function getImageDimensionsFromBuffer(buffer) {
      try {
        const metadata = await sharp(buffer).metadata();
       
        return { width: metadata.width, height: metadata.height };
      } catch (error) {
        console.error("Error getting image dimensions:", error);
        return null;
      }
    }

    const formData = await req.formData();

    const name = formData.get("name")?.toString();
    const date = formData.get("date")?.toString();
    const auditoriumId = formData.get("auditoriumId")?.toString();
    const auditoriumString = formData.get("auditorium")?.toString();
    const customAuditorium = auditoriumString ? JSON.parse(auditoriumString) : null;
    const description = formData.get("description")?.toString() || "";
    const subscription = formData.get("subscription") === "true";
    const foodItem = formData.get("foodItem") === "true";
    const locationUrl = formData.get("locationUrl")?.toString() || "";
    const locationDataString = formData.get("locationData")?.toString();
    const locationData = locationDataString ? JSON.parse(locationDataString) : null;
    const assignedorganisers = formData.get("organisers")?.toString() || "";
    const subscriptioncount = 0;
    const intrestcount = 0;

    // Use custom auditorium if provided, otherwise fetch from database
    let auditorium;
    if (customAuditorium) {
      auditorium = customAuditorium;
    } else {
      auditorium = await getAuditoriumById(auditoriumId);
      if (!auditorium) {
        return NextResponse.json(
          { error: "Auditorium Not Found." },
          { status: 409 }
        );
      }
    }

    const file = formData.get("image") as File | null;
    console.log(file);
    // const dimensions = await getImageDimensions(file.size);
    // console.log(dimensions);

    if (!name || !date || !auditoriumId || !file) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    let imagePath = null;

    if (file) {
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      
      const dimensions = await getImageDimensionsFromBuffer(buffer);

      if (!dimensions) {
        return NextResponse.json(
          { error: "Unable to read image dimensions" },
          { status: 400 }
        );
      }

      if (
        !(
          (dimensions.width === 1280 && dimensions.height === 640) ||
          (dimensions.width === 500 && dimensions.height === 750)
        )
      ) {
        return NextResponse.json(
          {
            error: `Allowed image dimensions: 1280x640 or 500x750. Uploaded: ${dimensions.width}x${dimensions.height}`,
          },
          { status: 400 }
        );
      }

      const ext = path.extname(file.name);
      const fileName = `${Date.now()}_event_template${ext}`;
      const uploadDir = path.join(process.cwd(), "public", "uploads", "events");

      await writeFile(path.join(uploadDir, fileName), buffer);
      imagePath = `/uploads/events/${fileName}`;
    }

    const eventData = {
      name,
      date: new Date(date),
      auditoriumId,
      auditorium,
      organisers: assignedorganisers,
      image: imagePath,
      bookedSeats: [],
      subscription,
      subscriptioncount,
      intrestcount,
      foodItem,
      description,
      locationUrl,
      locationData,
      createdBy: {
        user_id: current_userid,
        user_role: current_userrole,
      },
      isApproved: current_userrole == "OWNER" ? true : false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await createEvent(eventData);

    return NextResponse.json({
      id: result.insertedId,
      ...eventData,
    });
  } catch (error: any) {
    console.error(" Error creating event:", error);
    return NextResponse.json(
      { error: "Failed to create event", details: error.message },
      { status: 500 }
    );
  }
}

// export async function POST(req: Request) {
//   try {

//    const current_userid=req.headers.get("user-id");
//             const current_userrole=req.headers.get("user-role");
//     if (current_userrole!= 'ORGANISER' && current_userrole!= 'OWNER') {
//       return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
//     }

//     const body = await req.json();
//     const result = await createEvent({
//       name: body.name,
//       date: new Date(body.date),
//       auditoriumId: body.auditoriumId,
//       orgId: String(decoded.orgId)
//     });

//     return NextResponse.json({
//       id: result.insertedId,
//       name: body.name,
//       date: body.date,
//       auditoriumId: body.auditoriumId,
//       orgId: String(decoded.orgId)
//     });
//   } catch (error) {
//     return NextResponse.json({ error: 'Failed to create event' }, { status: 500 });
//   }
// }
