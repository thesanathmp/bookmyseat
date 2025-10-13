import { getAllAvailableSeats } from "@/lib/mongodb-direct";
import { NextRequest, NextResponse } from "next/server";


export async function POST(req:NextRequest,{params}:{params:{id:string}}) {

    const {id}=params;

    const data= await getAllAvailableSeats(id);

    return NextResponse.json({data});
    
}