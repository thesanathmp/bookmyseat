import { createPost, getEventById, getPosts } from "@/lib/mongodb-direct";
import { writeFile } from "fs/promises";
import { NextResponse } from "next/server";
import path from "path";

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");

    // Get posts for this specific event
    const list = await getPosts("null", id);

    return NextResponse.json(list);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch posts" },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const event = await getEventById(id);
    if (!event) {
      return NextResponse.json({ error: "Event Not Found" }, { status: 404 });
    }
    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");

    if (!["ORGANISER", "OWNER"].includes(current_userrole || "")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();

    const description = formData.get("description")?.toString() || "";

    const file = formData.get("image") as File | null;

    if (!file || !description) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    let imagePath = null;

    if (file) {
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const ext = path.extname(file.name);
      const fileName = `${Date.now()}_event_poster${ext}`;
      const uploadDir = path.join(process.cwd(), "public", "uploads", "posts");

      await writeFile(path.join(uploadDir, fileName), buffer);
      imagePath = `/uploads/posts/${fileName}`;
    }

    const postData = {
      eventId: id,
      image: imagePath,
      description,

      createdBy: {
        user_id: current_userid,
        user_role: current_userrole,
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await createPost(postData);

    return NextResponse.json({
      id: result.insertedId,
      ...postData,
    });
  } catch (error: any) {
    console.error(" Error creating post:", error);
    return NextResponse.json(
      { error: "Failed to create post", details: error.message },
      { status: 500 }
    );
  }
}
