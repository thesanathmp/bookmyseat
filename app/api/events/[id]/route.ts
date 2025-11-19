import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createEvent,
  deleteEvent,
  getAuditoriumById,
  getEventById,
  getEvents,
  softDeleteEvent,
  updateEvent,
} from "@/lib/mongodb-direct";
import { MongoClient, ObjectId } from "mongodb";
import path from "path";
import { unlink, writeFile } from "fs/promises";
import sharp from "sharp";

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
    const list = await getEventById(id);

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
        const address=formData.get("address")?.toString();
        const district=formData.get("district").toString();
        const auditoriumId = formData.get("auditoriumId")?.toString();
        const auditoriumString = formData.get("auditorium")?.toString();
        const customAuditorium = auditoriumString ? JSON.parse(auditoriumString) : null;
        const description = formData.get("description")?.toString() || "";
        const subscription = formData.get("subscription");
        const foodItem = formData.get("foodItem") ;
        const locationUrl=formData.get("locationUrl")?.toString();
        const locationDataString = formData.get("locationData")?.toString();
        const locationData = locationDataString ? JSON.parse(locationDataString) : null;
        const assignedorganisers = formData.get("organisers")?.toString() || "";
        const bookingtype= formData.get("bookingtype")?.toString() ;
        const eventtype= formData.get("eventtype")?.toString() ;
        const eventcategory= formData.get("eventcategory")?.toString() ;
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
    
        const vertical_image_file = formData.get("vertical_image") as File | null;
        const horizontal_image_file = formData.get("horizontal_image") as File | null;
        console.log(vertical_image_file);
        // const dimensions = await getImageDimensions(file.size);
        // console.log(dimensions);
    
        if (!name || !date || !auditoriumId  || !eventcategory||!eventtype||!bookingtype||!address||!district) {
          return NextResponse.json(
            { error: "Missing required fields" },
            { status: 400 }
          );
        }
          let horizontal_imagePath = null;
        let vertical_imagePath=null;
        if(vertical_image_file || horizontal_image_file){

        
    
      
    
        if (vertical_image_file) {
          const bytes = await vertical_image_file.arrayBuffer();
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
              (dimensions.width === 500 && dimensions.height === 750)
              
            )
          ) {
            return NextResponse.json(
              {
                error: `Allowed image dimensions vertical image: 500x750 . Uploaded: ${dimensions.width}x${dimensions.height}`,
              },
              { status: 400 }
            );
          }
    
          const ext = path.extname(vertical_image_file.name);
          const fileName = `${Date.now()}_event_template_vertical${ext}`;
          const uploadDir = path.join(process.cwd(), "public", "uploads", "events");
    
          await writeFile(path.join(uploadDir, fileName), buffer);
          vertical_imagePath = `/uploads/events/${fileName}`;
        }
    
    
        if (horizontal_image_file) {
          const bytes = await horizontal_image_file.arrayBuffer();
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
              (dimensions.width === 1280 && dimensions.height === 640)
              
            )
          ) {
            return NextResponse.json(
              {
                error: `Allowed image dimensions for horizontal image: 1280x640 . Uploaded: ${dimensions.width}x${dimensions.height}`,
              },
              { status: 400 }
            );
          }
    
          const ext = path.extname(horizontal_image_file.name);
          const fileName = `${Date.now()}_event_template_horizontal${ext}`;
          const uploadDir = path.join(process.cwd(), "public", "uploads", "events");
    
          await writeFile(path.join(uploadDir, fileName), buffer);
          horizontal_imagePath = `/uploads/events/${fileName}`;
        }
      }else{
         const result= await getEventById(id.toString());
         vertical_imagePath=result.vertical_image;
         horizontal_imagePath=result.horizontal_image
        }

    const eventData = {
      name,
      date: new Date(date),
      address,
      district,
      auditoriumId,
      auditorium,
      organisers: assignedorganisers,
      vertical_image: vertical_imagePath,
      horizontal_image:horizontal_imagePath,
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
      bookingtype:bookingtype,
      eventtype:eventtype,
      eventcategory:eventcategory,
      createdAt: new Date(),
      updatedAt: new Date(),
    };


    //  Update DB
    const result = await updateEvent(eventData, id,current_userid,current_userrole);

    if (result["isallorganiserRegistered"] == true) {
      return NextResponse.json({
        id: result["data"].insertedId,
        ...eventData,
      });
    } else {
      return NextResponse.json({
        message: "Organiser Not Registered.",
      });
    }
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
