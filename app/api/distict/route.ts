import {  getDistrict } from "@/lib/mongodb-direct";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  try {
   
    

    let list;

    list = await getDistrict();

    return NextResponse.json(list);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch events", errormessage: error },
      { status: 500 }
    );
  }
}