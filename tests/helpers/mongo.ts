import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { disconnectDB } from "@/lib/db/mongodb";

/**
 * Isolated in-memory MongoDB per integration test file.
 * Mirrors the cached binary version in CI/local caches and never touches real data.
 */
export interface TestMongo {
  uri: string;
  dbName: string;
  stop(): Promise<void>;
}

export const TEST_IP_HASH_SECRET = "test-only-ip-hash-secret-0123456789abcdef0123456789";

export async function startTestMongo(dbName = "adityadev_test"): Promise<TestMongo> {
  const mongo = await MongoMemoryServer.create({
    binary: { version: "8.0.12" },
    instance: { dbName },
  });
  const uri = mongo.getUri(dbName);

  process.env.MONGODB_URI = uri;
  process.env.MONGODB_DB_NAME = dbName;
  process.env.IP_HASH_SECRET = TEST_IP_HASH_SECRET;
  process.env.RATE_LIMIT_BYPASS = "false";
  process.env.ALLOW_INDEXING = "false";
  process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
  delete process.env.RESEND_API_KEY;
  delete process.env.TURNSTILE_SECRET_KEY;

  return {
    uri,
    dbName,
    stop: async () => {
      await disconnectDB();
      await mongo.stop();
    },
  };
}

/** Drop all data and indexes between tests within the same memory server. */
export async function dropTestDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
  } else {
    const uri = process.env.MONGODB_URI;
    const dbName = process.env.MONGODB_DB_NAME;
    if (!uri || !dbName) return;
    const tmp = await mongoose.createConnection(uri, { dbName }).asPromise();
    await tmp.dropDatabase();
    await tmp.close();
  }
}
