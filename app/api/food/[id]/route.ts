import {
  deleteFoodItem,
  getFoodItem,
  updateFoodItem,
} from "@/lib/mongodb-direct";
import { unlink, writeFile } from "fs/promises";
import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import path from "path";

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    let { id } = params;

    // Decode URL encoded values → %22 = "
    id = decodeURIComponent(id).trim();

    let result;

    // Case 1️⃣: Array of IDs → ["id1","id2"]
    if (id.startsWith("[") && id.endsWith("]")) {
      const cleaned = id.replace(/\s+/g, ""); // remove spaces
      const idArray = JSON.parse(cleaned);    // parse array
      result = await getFoodItem(idArray);
    }

    // Case 2️⃣: Fetch ALL foods
    else if (id === "null") {
      result = await getFoodItem("null");
    }

    // Case 3️⃣: Single ID
    else {
      result = await getFoodItem(id);
    }

    return NextResponse.json(result);

  } catch (error) {
    console.error("GET /food error:", error);
    return NextResponse.json(
      { error: "Failed to fetch food data" },
      { status: 500 }
    );
  }
}


export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");

    //  Allow only OWNER
    if (current_userrole !== "OWNER"&&current_userrole !== "ORGANISER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();

    const name = formData.get("name")?.toString();
    const category = formData.get("category")?.toString();
    const description = formData.get("description")?.toString() || "";
    const price = formData.get("price")?.toString();
    const file = formData.get("image") as File | null;

    if (!name || !category || !price) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    //  Find existing food item
    const existing = await getFoodItem(id);
    if (!existing) {
      return NextResponse.json(
        { error: "Food item not found" },
        { status: 404 }
      );
    }

    let imagePath = existing.image; // keep old image if new not uploaded

    //  If new image uploaded, save it and delete old one
    if (file) {
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const ext = path.extname(file.name);
      const fileName = `${Date.now()}_fooditem${ext}`;
      const uploadDir = path.join(process.cwd(), "public", "uploads", "foods");

      // Save new file
      await writeFile(path.join(uploadDir, fileName), buffer);
      imagePath = `/uploads/foods/${fileName}`;

      //  Delete old image safely
      if (existing.image && typeof existing.image === "string") {
        const oldPath = path.join(process.cwd(), "public", existing.image);
        try {
          await unlink(oldPath);
          console.log(` Deleted old image: ${oldPath}`);
        } catch (err: any) {
          if (err.code === "ENOENT") {
            console.warn(` Old image file not found: ${oldPath}`);
          } else {
            console.error(` Failed to delete old image:`, err);
          }
        }
      } else {
        console.warn(" existing.image is not a string:", existing.image);
      }

      //  Prepare update data
      const updateData = {
        name,
        category,
        description,
        price,
        image: imagePath,
        updatedAt: new Date(),
        createdBy: {
          user_id: current_userid,
          user_role: current_userrole,
        },
      };

      //  Update in DB
      const result = await updateFoodItem(updateData, id);

      return NextResponse.json({
        message: "Food item updated successfully!",
        data: result,
      });
    } else {
      // No new file uploaded, update without changing image
      const updateData = {
        name,
        category,
        description,
        price,
        image: imagePath, // keep existing image
        updatedAt: new Date(),
        createdBy: {
          user_id: current_userid,
          user_role: current_userrole,
        },
      };

      // Update in DB
      const result = await updateFoodItem(updateData, id);

      return NextResponse.json({
        message: "Food item updated successfully!",
        data: result,
      });
    }
  } catch (error: any) {
    console.error(" Error updating food item:", error);
    return NextResponse.json(
      { error: "Failed to update food item", details: error.message },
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
    const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");

    // Get events for this organiser
    const list = await deleteFoodItem(id);

    return NextResponse.json(list);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch events" },
      { status: 500 }
    );
  }
}
