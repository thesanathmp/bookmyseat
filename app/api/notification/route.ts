import { MongoClient, ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";

export async function GET(req: NextRequest,{params}:{params:{id : string}}) {

    const current_userid = req.headers.get("user-id");
  const current_userrole = req.headers.get("user-role");
  const client = new MongoClient(process.env.DATABASE_URL as string);

 

    await client.connect();
    const db = client.db();
    const collection = db.collection("Notification");
    const usercollection = db.collection("User");

    console.log(current_userid);

    const notifications = await collection
  .find({ "to._id": new ObjectId(current_userid) })
  .sort({ createdAt: -1 }) // optional: newest first
  .toArray();

  const notificationcount = await collection
  .find({ "to._id": new ObjectId(current_userid),isread:false })
  
  .toArray();


    console.log(notifications);

    return NextResponse.json({
      unreadcount:notificationcount.length,
      notification:notifications});

    

   
  
}


export async function PUT(req: NextRequest,{params}:{params:{id : string}}) {

    const current_userid = req.headers.get("user-id");
  const current_userrole = req.headers.get("user-role");
  const client = new MongoClient(process.env.DATABASE_URL as string);

 

    await client.connect();
    const db = client.db();
    const collection = db.collection("Notification");
    const usercollection = db.collection("User");

    console.log(current_userid);

    const notifications = await collection
  .find({ "to._id": new ObjectId(current_userid) })
  .sort({ createdAt: -1 }) // optional: newest first
  .toArray();

    for( const notification of notifications){
      await collection.updateOne({_id: notification._id},
        {
          $set:{
            isread: true
          }
        }
      )
    }
    console.log(notifications);

    return NextResponse.json({notifications});

    

   
  
}



