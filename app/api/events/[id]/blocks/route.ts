// import { NextResponse } from "next/server";
// import {
//   addBlockedSeats,
//   getBlockedSeats,
//   removeBlockedSeats,
//   getEventById,
// } from "@/lib/mongodb-direct";

// export const dynamic = "force-dynamic";

// async function ensureOrganiserAuth(req: Request, eventId: string) {
//   const hdr = req.headers.get("authorization") || "";
//   const token = hdr.startsWith("Bearer ") ? hdr.slice(7) : "";
//   const decoded: any = verifyToken(token);
//   if (!decoded || decoded.role !== "ORGANISER") {
//     return { ok: false, status: 401 as const, body: { error: "Unauthorized" } };
//   }
//   try {
//     const ev = await getEventById(eventId);
//     if (ev && ev.orgId && String(ev.orgId) !== String(decoded.orgId || "")) {
//       return { ok: false, status: 403 as const, body: { error: "Forbidden" } };
//     }
//   } catch {}
//   return { ok: true, decoded } as const;
// }

// export async function GET(
//   req: Request,
//   { params }: { params: { id: string } }
// ) {
//   try {
//     const auth = await ensureOrganiserAuth(req, params.id);
//     if (!("ok" in auth) || !auth.ok)
//       return NextResponse.json(auth.body, { status: auth.status });
//     const seats = await getBlockedSeats(params.id);
//     return NextResponse.json({ seats });
//   } catch (e: any) {
//     return NextResponse.json(
//       {
//         error: "Failed to fetch blocked seats",
//         message: e?.message || "Unknown error",
//       },
//       { status: 500 }
//     );
//   }
// }

// export async function POST(
//   req: Request,
//   { params }: { params: { id: string } }
// ) {
//   try {
//     const auth = await ensureOrganiserAuth(req, params.id);
//     if (!("ok" in auth) || !auth.ok)
//       return NextResponse.json(auth.body, { status: auth.status });
//     const body = await req.json().catch(() => ({}));
//     const seats = Array.isArray(body?.seats) ? body.seats : [];
//     const reason = typeof body?.reason === "string" ? body.reason : undefined;
//     const expiresAt = body?.expiresAt ? new Date(body.expiresAt) : undefined;
//     const updated = await addBlockedSeats({
//       eventId: params.id,
//       seats,
//       createdBy: auth.decoded?.id,
//       reason,
//       expiresAt: expiresAt || undefined,
//     });
//     return NextResponse.json({ seats: updated });
//   } catch (e: any) {
//     return NextResponse.json(
//       {
//         error: "Failed to block seats",
//         message: e?.message || "Unknown error",
//       },
//       { status: 500 }
//     );
//   }
// }

// export async function DELETE(
//   req: Request,
//   { params }: { params: { id: string } }
// ) {
//   try {
//     const auth = await ensureOrganiserAuth(req, params.id);
//     if (!("ok" in auth) || !auth.ok)
//       return NextResponse.json(auth.body, { status: auth.status });
//     const body = await req.json().catch(() => ({}));
//     const seats = Array.isArray(body?.seats) ? body.seats : [];
//     const updated = await removeBlockedSeats(params.id, seats);
//     return NextResponse.json({ seats: updated });
//   } catch (e: any) {
//     return NextResponse.json(
//       {
//         error: "Failed to unblock seats",
//         message: e?.message || "Unknown error",
//       },
//       { status: 500 }
//     );
//   }
// }
