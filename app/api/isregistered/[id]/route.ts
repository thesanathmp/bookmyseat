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
    const collection = db.collection("User");
    const org_collection = db.collection("OrganiserDetails");
    let userregistration_sts=false;
    let organiserregistration_sts=false;

    const user = await collection.findOne({
      _id:new ObjectId(id)
    });

    if(user){
    userregistration_sts=true;
    
    const organiser = await org_collection.findOne({
      organiserId:new ObjectId(id)
      
    });
    if(organiser){
      organiserregistration_sts=true;
    }
    }

     let registerdata={
      user_registration:userregistration_sts,
      organiser_registration:organiserregistration_sts,
      role:current_userrole

     }
     

    return NextResponse.json({registerdata});

    

   
  
}



