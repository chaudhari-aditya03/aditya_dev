import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { dropTestDatabase, startTestMongo, type TestMongo } from "../helpers/mongo";
import {
  checkDatabaseHealth,
  connectDB,
  disconnectDB,
  getDatabaseStatus,
  pingDatabase,
  syncAllIndexes,
} from "@/lib/db/mongodb";
import { ALL_MODELS } from "@/models";

let mongo: TestMongo;

beforeAll(async () => {
  mongo = await startTestMongo("adityadev_db_test");
  await dropTestDatabase();
});

afterAll(async () => {
  await mongo.stop();
});

describe("database connection and health", () => {
  it("connects once, reports healthy, and pings the configured database", async () => {
    expect(getDatabaseStatus()).toBe("disconnected");
    const first = await connectDB();
    const second = await connectDB();
    expect(second).toBe(first);
    expect(getDatabaseStatus()).toBe("connected");

    const health = await checkDatabaseHealth();
    expect(health.ok).toBe(true);
    expect(health.status).toBe("connected");
    expect(health.error).toBeNull();
    expect(health.latencyMs).toBeGreaterThanOrEqual(0);

    const ping = await pingDatabase();
    expect(ping.database).toBe("adityadev_db_test");
    expect(ping.latencyMs).toBeGreaterThanOrEqual(0);
  });

  it("syncs declared indexes for all 20 models without dropping collections", async () => {
    const summary = await syncAllIndexes();
    expect(summary.models).toBe(20);
    expect(Object.keys(summary.perModel)).toHaveLength(20);
    const declaredTotal = ALL_MODELS.reduce(
      (total, model) => total + model.schema.indexes().length,
      0,
    );
    expect(summary.indexes).toBe(declaredTotal);
    expect(summary.indexes).toBeGreaterThan(20);

    // Every collection has its _id index plus declared indexes; reruns are safe.
    const before = await Promise.all(
      ALL_MODELS.map((model) => model.collection.indexes().then((indexes) => indexes.length)),
    );
    const second = await syncAllIndexes();
    expect(second).toEqual(summary);
    const after = await Promise.all(
      ALL_MODELS.map((model) => model.collection.indexes().then((indexes) => indexes.length)),
    );
    expect(after).toEqual(before);
  });

  it("disconnects cleanly and can reconnect", async () => {
    await disconnectDB();
    expect(getDatabaseStatus()).toBe("disconnected");
    const health = await checkDatabaseHealth();
    expect(health.ok).toBe(true);
  });
});
