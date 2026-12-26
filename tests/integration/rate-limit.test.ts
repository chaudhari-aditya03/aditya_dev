import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { dropTestDatabase, startTestMongo, type TestMongo } from "../helpers/mongo";
import {
  assertRateLimit,
  buildRateLimitKey,
  checkRateLimit,
  RateLimitExceededError,
} from "@/lib/rate-limit";
import { RATE_LIMITS } from "@/config/limits";
import { RateLimitModel } from "@/models/rate-limit";

let mongo: TestMongo;
const T0 = new Date("2026-05-01T00:00:00.000Z");

function at(offsetMs: number): Date {
  return new Date(T0.getTime() + offsetMs);
}

beforeAll(async () => {
  mongo = await startTestMongo("adityadev_rate_limit_test");
});

afterAll(async () => {
  await mongo.stop();
});

beforeEach(async () => {
  await dropTestDatabase();
});

describe("checkRateLimit", () => {
  it("allows up to the limit, then denies and reports retry timing", async () => {
    const key = "contact:ip:test-client";
    const first = await checkRateLimit("contactIp", key, { now: T0 });
    expect(first).toMatchObject({
      allowed: true,
      limit: RATE_LIMITS.contactIp.limit,
      count: 1,
      remaining: 2,
      retryAfterSeconds: 0,
    });
    expect(first.resetAt.getTime()).toBe(T0.getTime() + RATE_LIMITS.contactIp.windowMs);

    await checkRateLimit("contactIp", key, { now: at(1_000) });
    const third = await checkRateLimit("contactIp", key, { now: at(2_000) });
    expect(third.allowed).toBe(true);
    expect(third.remaining).toBe(0);

    const fourth = await checkRateLimit("contactIp", key, { now: at(3_000) });
    expect(fourth.allowed).toBe(false);
    expect(fourth.count).toBe(4);
    expect(fourth.remaining).toBe(0);
    expect(fourth.retryAfterSeconds).toBeGreaterThan(0);
    expect(fourth.retryAfterSeconds).toBeLessThanOrEqual(600);

    // Independent keys do not share buckets.
    const other = await checkRateLimit("contactIp", "contact:ip:other-client", { now: at(3_000) });
    expect(other.allowed).toBe(true);
    expect(other.count).toBe(1);
  });

  it("starts a fresh window when the old one has elapsed and stores a TTL expiry", async () => {
    const key = "contact:ip:windowed";
    for (let i = 0; i < 4; i += 1) {
      await checkRateLimit("contactIp", key, { now: T0 });
    }
    const denied = await checkRateLimit("contactIp", key, { now: T0 });
    expect(denied.allowed).toBe(false);

    const stored = await RateLimitModel.findOne({ key }).lean();
    expect(stored?.count).toBe(5);
    expect(stored?.windowStart.getTime()).toBe(T0.getTime());
    expect(stored?.expiresAt.getTime()).toBe(
      T0.getTime() + RATE_LIMITS.contactIp.windowMs + 60_000,
    );

    const nextWindow = await checkRateLimit("contactIp", key, {
      now: at(RATE_LIMITS.contactIp.windowMs + 1),
    });
    expect(nextWindow.allowed).toBe(true);
    expect(nextWindow.count).toBe(1);
    expect(nextWindow.resetAt.getTime()).toBe(
      at(RATE_LIMITS.contactIp.windowMs + 1).getTime() + RATE_LIMITS.contactIp.windowMs,
    );
  });

  it("handles concurrent first-time upserts without losing increments", async () => {
    const key = "collaboration:ip:concurrent";
    const results = await Promise.all(
      Array.from({ length: 10 }, () => checkRateLimit("collaborationIp", key, { now: T0 })),
    );
    expect(results.filter((result) => result.allowed)).toHaveLength(3);
    expect(results.map((result) => result.count).sort((a, b) => a - b)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
    expect(await RateLimitModel.countDocuments({ key })).toBe(1);
    expect((await RateLimitModel.findOne({ key }).lean())?.count).toBe(10);
  });

  it("throws a 429-ready AppError through assertRateLimit", async () => {
    const key = "contact:ip:assert";
    await assertRateLimit("contactIp", key, { now: T0 });
    await assertRateLimit("contactIp", key, { now: T0 });
    await assertRateLimit("contactIp", key, { now: T0 });

    try {
      await assertRateLimit("contactIp", key, { now: T0 });
      expect.unreachable("expected rate limit error");
    } catch (error) {
      expect(error).toBeInstanceOf(RateLimitExceededError);
      expect(error).toMatchObject({ code: "RATE_LIMITED", status: 429 });
      const rateError = error as RateLimitExceededError;
      expect(rateError.retryAfterSeconds).toBeGreaterThan(0);
      expect(rateError.resetAt?.getTime()).toBe(T0.getTime() + RATE_LIMITS.contactIp.windowMs);
    }
  });

  it("validates keys and exposes all configured scopes with stable limits", async () => {
    expect(Object.keys(RATE_LIMITS).sort()).toEqual([
      "collaborationEmail",
      "collaborationIp",
      "contactEmail",
      "contactIp",
      "loginIp",
      "loginPair",
      "mediaUploadAdmin",
      "searchIp",
    ]);
    await expect(checkRateLimit("searchIp", "", { now: T0 })).rejects.toThrow(/1–200 characters/);
    await expect(checkRateLimit("searchIp", "x".repeat(201), { now: T0 })).rejects.toThrow(
      /1–200 characters/,
    );
    expect(buildRateLimitKey("contact", "ip", "abc")).toBe("contact:ip:abc");
  });

  it("keeps every scope's configured window", async () => {
    // Sanity-check the documented 24 h email windows and 30/hour upload window.
    expect(RATE_LIMITS.contactEmail.windowMs).toBe(24 * 60 * 60_000);
    expect(RATE_LIMITS.collaborationEmail.windowMs).toBe(24 * 60 * 60_000);
    expect(RATE_LIMITS.mediaUploadAdmin.limit).toBe(30);
    expect(RATE_LIMITS.loginPair.limit).toBe(5);

    const doc = await mongoose.connection
      .db!.collection("ratelimits")
      .indexes()
      .catch(() => []);
    // The index may not exist until first write/init; verify declared schema instead.
    expect(
      RateLimitModel.schema.indexes().some(([, options]) => options.expireAfterSeconds === 0),
    ).toBe(true);
    expect(Array.isArray(doc)).toBe(true);
  });
});
