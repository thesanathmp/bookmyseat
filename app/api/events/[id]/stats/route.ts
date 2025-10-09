// import { NextRequest, NextResponse } from "next/server";
// import { PrismaClient } from "@prisma/client";
// import jwt from "jsonwebtoken";
// import { getEventById } from "@/lib/mongodb-direct";

// const prisma = new PrismaClient();

// export async function GET(
//   request: NextRequest,
//   { params }: { params: { id: string } }
// ) {
//   try {
//     const eventId = params.id;
//     const authHeader = request.headers.get("authorization");

//     if (!authHeader || !authHeader.startsWith("Bearer ")) {
//       return NextResponse.json(
//         { error: "Authorization token required" },
//         { status: 401 }
//       );
//     }

//     const token = authHeader.substring(7);

//     try {
//       const decoded = jwt.verify(
//         token,
//         process.env.JWT_SECRET || "fallback-secret"
//       ) as any;

//       // Verify gate keeper has access to this event
//       if (decoded.role === "GATEKEEPER" && decoded.eventId !== eventId) {
//         return NextResponse.json(
//           { error: "Access denied to this event" },
//           { status: 403 }
//         );
//       }
//       // Verify organiser only accesses their own event
//       if (decoded.role === "ORGANISER") {
//         try {
//           const ev = await getEventById(eventId);
//           if (
//             ev &&
//             ev.orgId &&
//             String(ev.orgId) !== String(decoded.orgId || "")
//           ) {
//             return NextResponse.json(
//               { error: "Forbidden: event does not belong to organiser" },
//               { status: 403 }
//             );
//           }
//         } catch {}
//       }
//     } catch (error) {
//       return NextResponse.json({ error: "Invalid token" }, { status: 401 });
//     }

//     // Get booking statistics
//     const bookings = await prisma.booking.findMany({
//       where: { eventId },
//       select: {
//         seats: true,
//         total: true,
//         status: true,
//       },
//     });

//     const stats = {
//       totalBookings: bookings.length,
//       totalSeats: bookings.reduce(
//         (sum, booking) => sum + booking.seats.length,
//         0
//       ),
//       totalRevenue: bookings.reduce((sum, booking) => sum + booking.total, 0),
//       paidBookings: bookings.filter((booking) => booking.status === "PAID")
//         .length,
//       pendingBookings: bookings.filter(
//         (booking) => booking.status === "PENDING"
//       ).length,
//     };

//     return NextResponse.json(stats);
//   } catch (error) {
//     return NextResponse.json(
//       { error: "Internal server error" },
//       { status: 500 }
//     );
//   }
// }
