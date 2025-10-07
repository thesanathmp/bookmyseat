import clientPromise from "@/lib/mongo_db";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from 'bcryptjs';
import { createFoodItem, getEvents, getFoodItem } from "@/lib/mongodb-direct";
import path from "path";
import { writeFile } from "fs/promises";

export async function POST(req: NextRequest) {
    try {


        const current_userid = req.headers.get("user-id");
        const current_userrole = req.headers.get("user-role");

        if (!['OWNER'].includes(current_userrole || '')) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const formData = await req.formData();

        const name = formData.get("name")?.toString();
        const category = formData.get("category")?.toString();
        const description = formData.get("description")?.toString() || "";
        const price = formData.get("price");
        const file = formData.get("image") as File | null;

        if (!name || !category || !description || !price || !file) {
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
            const fileName = `${Date.now()}_fooditem${ext}`;
            const uploadDir = path.join(process.cwd(), "public", "uploads", "foods");


            await writeFile(path.join(uploadDir, fileName), buffer);
            imagePath = `/uploads/foods/${fileName}`;
        }
        const foodItem = {
            "name": name,
            "category": category,
            "description": description,
            "price": price,
            "image": imagePath
        }
        const result = await createFoodItem(foodItem);

        // Return success response
        return NextResponse.json({
            message: "Created Successfully!!",
            data: result
        }, { status: 200 });

    } catch (error) {
        // Catch any server errors and return 500 response
        return NextResponse.json({
            error: String(error)
        }, { status: 500 });
    }
}


export async function GET(req: Request) {
    try {
        // const { id} =params;
        const current_userid = req.headers.get("user-id");
        const current_userrole = req.headers.get("user-role");


        // Get events for this organiser
        const list = await getFoodItem("null");



        return NextResponse.json(list);
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch events' }, { status: 500 });
    }
}
