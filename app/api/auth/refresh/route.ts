// import { NextRequest, NextResponse } from "next/server";
// import { verifyRefreshToken, signToken, JWTPayload } from "@/lib/auth";

// export async function POST(request: NextRequest) {
//   try {
//     // Get refresh token from cookies
//     const refreshToken = request.cookies.get("refresh_token")?.value;

//     if (!refreshToken) {
//       return NextResponse.json(
//         { error: "Refresh token not found", code: "MISSING_REFRESH_TOKEN" },
//         { status: 401 }
//       );
//     }

//     // Verify refresh token
//     const payload = verifyRefreshToken(refreshToken);
//     if (!payload) {
//       return NextResponse.json(
//         {
//           error: "Invalid or expired refresh token",
//           code: "INVALID_REFRESH_TOKEN",
//         },
//         { status: 401 }
//       );
//     }

//     // Generate new access token
//     const newAccessToken = signToken({
//       id: payload.id,
//       role: payload.role,
//       orgId: payload.orgId,
//       eventId: payload.eventId,
//       username: payload.username,
//     });

//     // Return new access token
//     return NextResponse.json({
//       success: true,
//       token: newAccessToken,
//       user: {
//         id: payload.id,
//         role: payload.role,
//         orgId: payload.orgId,
//         eventId: payload.eventId,
//         username: payload.username,
//       },
//     });
//   } catch (error) {
//     return NextResponse.json(
//       { error: "Internal server error", code: "INTERNAL_ERROR" },
//       { status: 500 }
//     );
//   }
// }
