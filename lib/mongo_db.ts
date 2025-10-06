import { MongoClient } from "mongodb";

const dbUrl = process.env.DATABASE_URL as string;
if (!dbUrl) {
  throw new Error("DATABASE_URL is required");
}

const client = new MongoClient(dbUrl);

// Reuse connection across hot reloads in Next.js
let clientPromise: Promise<MongoClient>;

if (process.env.NODE_ENV === "development") {
  // @ts-ignore
  if (!global._mongoClientPromise) {
    // Only connect once in dev
    // @ts-ignore
    global._mongoClientPromise = client.connect();
  }
  // @ts-ignore
  clientPromise = global._mongoClientPromise;
} else {
  clientPromise = client.connect();
}

export default clientPromise;
