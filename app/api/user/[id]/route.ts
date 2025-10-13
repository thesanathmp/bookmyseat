import { MongoClient, ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";

export async function GET(req: NextRequest,{params}:{params:{id : string}}) {

    const { id}=params;
  const client = new MongoClient(process.env.DATABASE_URL as string);
const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");
 

    await client.connect();
    const db = client.db();
    const collection = db.collection("Customer");

    const user = await collection.findOne({
      _id:new ObjectId(id)
    });

    return NextResponse.json({user});

    

   
  
}



