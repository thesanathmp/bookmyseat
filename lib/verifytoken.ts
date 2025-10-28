import { jwtVerify } from "jose";

const JWT_CONFIG = {
  secret: process.env.JWT_SECRET || "your-production-secret-key-change-this",
};

export async function verify(token) {
  try {
    const secret = new TextEncoder().encode(JWT_CONFIG.secret);
    const { payload } = await jwtVerify(token, secret);

    if (!("id" in payload) || !("role" in payload)) {
      console.log("Invalid token payload:", payload);
      return null;
    }
console.log("Payload", payload);
    return payload; // returns the decoded payload object
  } catch (error) {
    if (error.code === "ERR_JWT_EXPIRED") {
        console.log("Token expired");
        return "expired";
      
    } else {
        console.log("Invalid token:", error.message);
        return "invalid";
      
    }
    return null;
  }
}
