import { NextResponse } from "next/server";
import { MongoClient, ObjectId } from "mongodb";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  try {
    const { id } = params;
   const current_userrole = req.headers.get("user-role");
    const current_userid = req.headers.get("user-id");
    if (current_userrole != "OWNER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const uri = process.env.DATABASE_URL;
    if (!uri) throw new Error("DATABASE_URL missing in .env.local");

    const client = new MongoClient(uri);
    await client.connect();
    const db = client.db();

    // Parse multipart/form-data
    const formData = await req.formData();

    const name = formData.get("name")?.toString();
    const eventtype = formData.get("eventtype")?.toString();
    const eventcategory = formData.get("eventcategory")?.toString();
    const organiserRaw = formData.get("organiser")?.toString();
    const file = formData.get("defaultimage") as File | null;

    // 🧠 Handle organiser
    const organiserIds =
      organiserRaw && organiserRaw.startsWith("[")
        ? JSON.parse(organiserRaw).map((id: string) => new ObjectId(id))
        : organiserRaw
        ? [new ObjectId(organiserRaw)]
        : [];

    // 🖼 Handle image upload (optional)
    let imagePath: string | null = null;
    if (file && file.size > 0) {
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      // Ensure upload folder exists
      const uploadDir = path.join(process.cwd(), "public/uploads/teams");
      if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

      const fileName = `${Date.now()}-${file.name.replace(/\s+/g, "_")}`;
      const filePath = path.join(uploadDir, fileName);
      fs.writeFileSync(filePath, buffer);

      imagePath = `/uploads/teams/${fileName}`;
    }

    // Build update data
    const updateData: any = {};
    if (name) updateData.name = name;
    if (eventtype) updateData.eventtype = eventtype;
    if (eventcategory) updateData.eventcategory = eventcategory;
    if (organiserIds.length) updateData.organiser = organiserIds;
    if (imagePath) updateData.defaultimage = imagePath;

    updateData.updatedAt = new Date();

    // 🧾 Update team
    const result = await db.collection("Teams").updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );

    await client.close();

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }

    return NextResponse.json(
      {
        message: " Team updated successfully",
        updated: updateData,
      },
      { status: 200 }
    );
  } catch (err: any) {
    console.error("❌ Team update error:", err);
    return NextResponse.json(
      { error: "Failed to update team", details: err.message },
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

   const current_userrole = req.headers.get("user-role");
    const current_userid = req.headers.get("user-id");
    if (current_userrole != "OWNER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const uri = process.env.DATABASE_URL;
    if (!uri) throw new Error("DATABASE_URL missing in .env.local");

    const client = new MongoClient(uri);
    await client.connect();
    const db = client.db();

    // 🔍 Find existing team to remove image if needed
    const existingTeam = await db
      .collection("Teams")
      .findOne({ _id: new ObjectId(id) });

    if (!existingTeam) {
      await client.close();
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }

    // 🗑 Delete the document
    await db.collection("Teams").deleteOne({ _id: new ObjectId(id) });

    // 🖼 Delete old image file (if exists)
    if (existingTeam.defaultimage) {
      const imagePath = path.join(process.cwd(), "public", existingTeam.defaultimage);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
        console.log(`🧹 Deleted image: ${imagePath}`);
      }
    }

    await client.close();

    return NextResponse.json(
      { message: " Team deleted successfully" },
      { status: 200 }
    );
  } catch (err: any) {
    console.error("❌ Team delete error:", err);
    return NextResponse.json(
      { error: "Failed to delete team", details: err.message },
      { status: 500 }
    );
  }
}
