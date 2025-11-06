import { NextRequest, NextResponse } from "next/server";

import { MongoClient, ObjectId } from "mongodb";
import * as XLSX from "xlsx";
import fs from "fs/promises";
import path from "path";
import fetch from "node-fetch";

// ✅ Environment variable for Google Geocoding
const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!;

// ✅ Helper: Convert Google Maps URL → structured location info
// ✅ Helper: Convert Google Maps URL → structured location info
interface GeocodeResponse {
  status: string;
  results?: Array<{
    formatted_address: string;
    geometry: { location: { lat: number; lng: number } };
    address_components: Array<{
      long_name: string;
      short_name: string;
      types: string[];
    }>;
  }>;
}

async function expandGoogleMapsUrl(shortUrl: string): Promise<string | null> {
  try {
    const res = await fetch(shortUrl, { method: "GET", redirect: "follow" });
    return res.url;
  } catch (err) {
    console.error("❌ Failed to expand URL:", err);
    return null;
  }
}

function extractCoords(url: string): { lat: number; lng: number } | null {
  const match = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (!match) return null;
  const [, lat, lng] = match.map(Number);
  return { lat, lng };
}

function extractPlusCode(url: string): string | null {
  const match = decodeURIComponent(url).match(
    /([23456789CFGHJMPQRVWX]{4,}\+[23456789CFGHJMPQRVWX]{2,})/i
  );
  return match ? match[1] : null;
}

async function geocodeText(query: string) {
  const endpoint = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
    query
  )}&key=${GOOGLE_MAPS_API_KEY}`;
  const res = await fetch(endpoint);
  const data: any = await res.json();

  if (data.status !== "OK") {
    console.warn("⚠️ Text geocoding failed:", data.status);
    return null;
  }

  const result = data.results[0];
  return {
    formatted_address: result.formatted_address,
    lat: result.geometry.location.lat,
    lng: result.geometry.location.lng,
  };
}

async function reverseGeocode(lat: number, lng: number) {
  const endpoint = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${GOOGLE_MAPS_API_KEY}`;
  const res = await fetch(endpoint);
  const data: any = await res.json();

  if (data.status !== "OK") {
    console.warn("⚠️ Reverse geocoding failed:", data.status);
    return null;
  }

  const result = data.results[0];
  return {
    formatted_address: result.formatted_address,
    lat,
    lng,
  };
}

export async function getAddressFromMapsUrl(shortUrl: string) {
  const expanded = await expandGoogleMapsUrl(shortUrl);
  if (!expanded) return null;

  // 1️⃣ Try coordinates
  const coords = extractCoords(expanded);
  if (coords) return await reverseGeocode(coords.lat, coords.lng);

  // 2️⃣ Try Plus Code (like HMQW+3G3)
  const plusCode = extractPlusCode(expanded);
  if (plusCode) {
    const geo = await geocodeText(plusCode);
    if (geo) return geo;
  }

  // 3️⃣ Fallback: use text part of URL
  const pathMatch = decodeURIComponent(expanded).match(
    /\/maps\/place\/([^/]+)/
  );
  if (pathMatch) {
    const query = pathMatch[1].replace(/\+/g, " ");
    const geo = await geocodeText(query);
    if (geo) return geo;
  }

  console.warn(
    "⚠️ Could not parse any usable location info from URL:",
    expanded
  );
  return null;
}

// ✅ File upload directory
const uploadDir = path.join(process.cwd(), "public", "uploads", "events");

// ✅ Utility to validate URL
const isValidUrl = (str: string) => {
  try {
    new URL(str);
    return true;
  } catch {
    return false;
  }
};

// ✅ Utility: parse Excel/CSV
function parseFile(buffer: Buffer) {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const sheetName = workbook.SheetNames[0];
  const data = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
  return data;
}

// ✅ POST: Bulk Event Creation
export async function POST(req: NextRequest) {
  try {
    const current_userrole = req.headers.get("user-role");
    const current_userid = req.headers.get("user-id");
    if (current_userrole != "OWNER" && current_userrole != "ORGANISER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const uri = process.env.DATABASE_URL;
    if (!uri) {
      throw new Error(
        "DATABASE_URL is required. Set it in your environment (.env.local)"
      );
    }
    const client = new MongoClient(uri);
    const formData = await req.formData();
    const file = formData.get("file") as File;
    if (!file) {
      return NextResponse.json(
        { error: "File is required for bulk upload" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const eventsData = parseFile(buffer);

    await fs.mkdir(uploadDir, { recursive: true });
    await client.connect();
    const db = client.db();
    const events = db.collection("Event");

    const createdEvents = [];

    for (const row of eventsData) {
      const { name, description, eventDate, team, locationUrl } = row as any;

      // --- Validation ---
      if (!name || !eventDate) {
        console.warn("❌ Missing required fields in row:", row);
        continue;
      }

      const parsedDate = new Date(eventDate);
      if (isNaN(parsedDate.getTime())) {
        console.warn("❌ Invalid date:", eventDate);
        continue;
      }

      const location = locationUrl
        ? await getAddressFromMapsUrl(locationUrl)
        : null;

      const teamresult = await db.collection("Teams").findOne({ name: team });
      console.log(teamresult);

      const eventDoc = {
        name: name.trim(),
        date: parsedDate,
        description: description || "",
        eventcategory: teamresult.eventcategory,
        organisers: teamresult.organiser,
        subscription: false,
        subscriptioncount: 0,
        intrestcount: 0,
        foodItem: false,
        bookingtype:teamresult.eventtype,
        eventtype: teamresult.eventtype,
        vertical_image: teamresult.defaultimage,
        horizontal_image: teamresult.defaultimage,
        eventDate: parsedDate,
        locationUrl: locationUrl || null,
        location: location,
        isApproved: current_userrole == "OWNER" ? true : false,
        isDeleted: false,
        isPriority: false,
        priorityId: 0,
        createdBy: {
          user_id: current_userid,
          user_role: current_userrole,
        },
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const inserted = await events.insertOne(eventDoc);
      createdEvents.push({ ...eventDoc, _id: inserted.insertedId });
    }

    return NextResponse.json({
      success: true,
      message: `${createdEvents.length} events created successfully`,
      events: createdEvents,
    });
  } catch (error: any) {
    console.error("❌ Bulk Event Creation Error:", error);
    return NextResponse.json(
      { error: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
