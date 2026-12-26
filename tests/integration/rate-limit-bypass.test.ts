import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { dropTestDatabase, startTestMongo, type TestMongo } from "../helpers/mongo";
import { checkRateLimit } from "@/lib/rate-limit";
import { connectDB } from "@/lib/db/mongodb";
import { RATE_LIMITS } from "@/config/limits";
import { RateLimitModel } from "@/models/rate-limit";

let mongo: TestMongo;

beforeAll(async () => {
  mongo = await startTestMongo("adityadev_rate_limit_bypass_test");
  // Only honored outside production; read lazily by getServerEnv().
  process.env.RATE_LIMIT_BYPASS = "true";
  await dropTestDatabase();
  await connectDB();
});

afterAll(async () => {
  await mongo.stop();
});

describe("RATE_LIMIT_BYPASS outside production", () => {
  it("allows unlimited requests without writing buckets", async () => {
    const now = new Date("2026-05-01T00:00:00.000Z");
    for (let i = 0; i < RATE_LIMITS.contactIp.limit + 5; i += 1) {
      const result = await checkRateLimit("contactIp", "contact:ip:bypass", { now });
      expect(result).toEqual({
        allowed: true,
        limit: RATE_LIMITS.contactIp.limit,
        remaining: RATE_LIMITS.contactIp.limit,
        count: 0,
        resetAt: new Date(now.getTime() + RATE_LIMITS.contactIp.windowMs),
        retryAfterSeconds: 0,
      });
    }
    expect(await RateLimitModel.countDocuments()).toBe(0);
  });
});
