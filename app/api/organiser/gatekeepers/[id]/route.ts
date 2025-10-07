import clientPromise from "@/lib/mongo_db";
import { useRouter } from "next/router";
import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from 'mongodb';
import bcrypt from "bcryptjs";


export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
    try {

        const { id } = params;
        // Connect to MongoDB
        const client = await clientPromise;
        const db = client.db("bookmyseat");

        // Check if a user with same role and id already exists
        const user = await db.collection("User").findOne({
            $and: [
                { role: "GATEKEEPER" },
                { _id: new ObjectId(id.toString()) }
            ]
        });

        // If user already exists, return a message
        if (!user) {
            return NextResponse.json({
                message: "No User Found.",
            }, { status: 200 });
        } else if (user) {


            // Return success response
            return NextResponse.json({
                user
            }, { status: 200 });
        }
    } catch (error) {
        // Catch any server errors and return 500 response
        return NextResponse.json({
            error: String(error)
        }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
    try {

        const { id } = params;
        // Connect to MongoDB
        const client = await clientPromise;
        const db = client.db("bookmyseat");

        // Check if a user with same role and id already exists
        const user = await db.collection("User").findOneAndDelete({
            $and: [
                { role: "GATEKEEPER" },
                { _id: new ObjectId(id.toString()) }
            ]
        });

        // If user already exists, return a message
        if (!user) {
            return NextResponse.json({
                message: "No User Found.",
            }, { status: 200 });
        } else if (user) {


            // Return success response
            return NextResponse.json({
                message: "Gatekeeper Deleted Successfully."
            }, { status: 200 });
        }
    } catch (error) {
        // Catch any server errors and return 500 response
        return NextResponse.json({
            error: String(error)
        }, { status: 500 });
    }
}


export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
    try {

        const { id } = params;
        // Parse JSON body from the incoming POST request
        const { gatekeeper } = await req.json();

        // Connect to MongoDB
        const client = await clientPromise;
        const db = client.db("bookmyseat");

        // Destructure fields from organiser object
        const { email, name, role, mobile, password, status } = gatekeeper;

        // Validate required fields
        if (!email || !mobile || !name || !role || !password) {
            return NextResponse.json(
                { error: "Please fill all required fields." },
                { status: 400 } // Bad Request
            );
        }

        // Check if a user with same email or mobile already exists
        const user = await db.collection("User").findOne({
            $and: [
                { email: gatekeeper.email },
                { mobile: gatekeeper.mobile }
            ]
        });

        // Hash the password before storing it in the database
        const hashedPassword = await bcrypt.hash(password, 12);

        // If user already exists, return a message
        if (!user) {
            return NextResponse.json({
                message: "User Not Found.",
            }, { status: 200 });
        }
        // Count existing users to generate a simple unique orgId
        let count = await db.collection("User").countDocuments();
        const current_userid = req.headers.get("user-id");
        const current_userrole = req.headers.get("user-role");
        // Insert new organiser into the User collection
        const newuser = await db.collection("User").updateOne(
            { _id: new ObjectId(id.toString()) }
            , {
                $set: {
                    name: name,                   // organiser's name
                    email: email,                 // organiser's email
                    password: hashedPassword,     // hashed password
                    mobile: mobile,               // organiser's mobile
                    role: "GATEKEEPER",            // role set to ORGANISER
                    status: status,             // default status
                    orgId: user.orgId,           // generate orgId based on count
                    createdBy: {
                        "user_id": current_userid,
                        "user_role": current_userrole
                    },
                    createdAt: user.createdAt,
                    updatedAt: new Date()       // current timestamp
                }
            });

        // Return success response
        return NextResponse.json({
            message: "Gatekeeper Updated Successfully!!"
        }, { status: 200 });

    } catch (error) {
        // Catch any server errors and return 500 response
        return NextResponse.json({
            error: String(error)
        }, { status: 500 });
    }
}