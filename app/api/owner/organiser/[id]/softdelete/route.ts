import clientPromise from "@/lib/mongo_db";
import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    // Connect to MongoDB
    const client = await clientPromise;
    const db = client.db("bookmyseat");

    // Check if a user with same role and id already exists
    const user = await db.collection("User").findOneAndUpdate(
      { _id: new ObjectId(id.toString()) },{
        $set:{
            isDeleted:true
        }
      }
    );

    // If user already exists, return a message
    if (!user) {
      return NextResponse.json(
        {
          message: "No User Found.",
        },
        { status: 200 }
      );
    } else if (user) {
      // Return success response
      return NextResponse.json(
        {
          message: "User Deleted Successfully.",
        },
        { status: 200 }
      );
    }
  } catch (error) {
    // Catch any server errors and return 500 response
    return NextResponse.json(
      {
        error: String(error),
      },
      { status: 500 }
    );
  }
}