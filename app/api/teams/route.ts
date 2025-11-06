import { NextResponse } from "next/server";
import { MongoClient, ObjectId } from "mongodb";
import fs from "fs";
import path from "path";



export async function POST(req: Request) {
  try {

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

    if (!name) {
      return NextResponse.json({ error: "Team name is required" }, { status: 400 });
    }

    const isexists= await db.collection("Teams").findOne({name : {$eq: name}}); 
    if(isexists){
        return NextResponse.json({ error: "Team name already exists." }, { status: 400 });
    }

    //  Handle organiser(s)
    const organiserIds =
      organiserRaw && organiserRaw.startsWith("[")
        ? JSON.parse(organiserRaw).map((id: string) => new ObjectId(id))
        : organiserRaw
        ? [new ObjectId(organiserRaw)]
        : [];

    //  Handle image upload
    let imagePath: string | null = null;
    if (file) {
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      // Ensure folder exists
      const uploadDir = path.join(process.cwd(), "public/uploads/teams");
      if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

      // Create unique filename
      const fileName = `${Date.now()}-${file.name.replace(/\s+/g, "_")}`;
      const filePath = path.join(uploadDir, fileName);

      // Save file to /public/uploads/teams
      fs.writeFileSync(filePath, buffer);

      imagePath = `/uploads/teams/${fileName}`;
    }

    //  Insert document into MongoDB
    const result = await db.collection("Teams").insertOne({
      name,
      defaultimage: imagePath,
      eventtype,
      eventcategory,
      organiser: organiserIds,
      createdAt: new Date(),
    });

    await client.close();

    return NextResponse.json(
      {
        message: " Team created successfully",
        id: result.insertedId,
        image: imagePath,
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error("❌ Team creation error:", err);
    return NextResponse.json(
      { error: "Failed to create team", details: err.message },
      { status: 500 }
    );
  }
}
