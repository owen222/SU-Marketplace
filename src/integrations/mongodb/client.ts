import { MongoClient, Db } from "mongodb";
import dotenv from "dotenv";

dotenv.config();

const uri = process.env.ATLAS_URI!;
const dbName = process.env.MONGO_DB!;

let client: MongoClient;
let db: Db;

export async function connectMongo(): Promise<Db> {
  if (db) return db;

  try {
    client = new MongoClient(uri);
    await client.connect();
    console.log("✅ MongoDB connected");

    db = client.db(dbName);
    return db;
  } catch (error) {
    console.error("❌ MongoDB connection error:", error);
    throw error;
  }
}

export function getMongoDB(): Db {
  if (!db) throw new Error("MongoDB not initialized — call connectMongo() first");
  return db;
}
