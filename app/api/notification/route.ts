import { MongoClient, ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest,{params}:{params:{id : string}}) {

    const data = await req.json();
    const {from, to, message}=data;
  const client = new MongoClient(process.env.DATABASE_URL as string);
const current_userid = req.headers.get("user-id");
    const current_userrole = req.headers.get("user-role");
 

    await client.connect();
    const db = client.db();
    const collection = db.collection("Notification");

    const user = await collection.insertOne({
      from: from,
      to:to,
      message:message
    });

    return NextResponse.json({user});

    

   
  
}



