import { afterAll, describe, expect, it } from "vitest";
import {
  checkDatabaseHealth,
  connectDB,
  disconnectDB,
  describeDatabaseError,
  pingDatabase,
  toDatabaseConnectionError,
  toSafeDatabaseMessage,
} from "@/lib/db/mongodb";

process.env.MONGODB_URI = "mongodb://127.0.0.1:27999/adityadev_unreachable_test";
process.env.MONGODB_DB_NAME = "adityadev_unreachable_test";
process.env.IP_HASH_SECRET = "test-only-ip-hash-secret-0123456789abcdef0123456789";

afterAll(async () => {
  await disconnectDB();
});

describe("database connection failures", () => {
  it("reports health failure with a readable message and no raw config", async () => {
    const health = await checkDatabaseHealth();
    expect(health.ok).toBe(false);
    expect(health.status).not.toBe("connected");
    expect(health.error).toBeTruthy();
    expect(health.error).toMatch(/MongoDB|database/i);
    expect(health.error).not.toContain("27017");
    expect(health.error).not.toContain("mongodb://");
    expect(health.error).not.toContain("IP_HASH_SECRET");
  });

  it("wraps connection failures in a typed 503 AppError without credentials", async () => {
    await expect(connectDB()).rejects.toMatchObject({ code: "DB_UNAVAILABLE", status: 503 });
    await expect(connectDB()).rejects.toThrow(/database|MongoDB/i);

    try {
      await connectDB();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      expect(message).not.toMatch(/mongodb:\/\//i);
      expect(message).not.toContain("adityadev_unreachable_test");
    }
  });

  it("explains common failure signals safely and scrubs connection strings", () => {
    expect(describeDatabaseError(new Error("Authentication failed."))).toMatch(
      /authentication failed/i,
    );
    expect(describeDatabaseError(new Error("getaddrinfo ENOTFOUND cluster.example"))).toMatch(
      /Could not resolve the MongoDB host/,
    );
    expect(describeDatabaseError(new Error("connect ECONNREFUSED 127.0.0.1:27017"))).toMatch(
      /connection refused/,
    );
    expect(describeDatabaseError(new Error("MongoServerSelectionError: timed out"))).toMatch(
      /timed out/,
    );
    expect(describeDatabaseError(new Error("Invalid connection string"))).toMatch(
      /not a valid MongoDB connection string/,
    );
    expect(describeDatabaseError(new Error("random failure"))).toMatch(
      /Could not connect to MongoDB/,
    );

    const wrapped = toDatabaseConnectionError(
      new Error("connect ECONNREFUSED mongodb://user:secret@127.0.0.1:27017/adityadev"),
    );
    expect(wrapped.code).toBe("DB_UNAVAILABLE");
    expect(wrapped.status).toBe(503);
    expect(wrapped.message).not.toContain("secret");
    expect(wrapped.message).not.toContain("user:");
    expect(wrapped.message).toContain("mongodb://<redacted>");

    expect(toSafeDatabaseMessage(new Error("getaddrinfo ENOTFOUND db"))).toMatch(
      /Could not resolve/,
    );
  });

  it("fails pingDatabase in an environment where no server is reachable", async () => {
    // Ensure process.env still points to the unreachable test port.
    expect(process.env.MONGODB_URI).toContain("27999");
    await expect(pingDatabase()).rejects.toMatchObject({ code: "DB_UNAVAILABLE" });
  });
});
