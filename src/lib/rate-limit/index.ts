/**
 * MongoDB fixed-window rate limiter.
 *
 * Each bucket is a single `RateLimit` document updated with one atomic
 * aggregation-pipeline `findOneAndUpdate` (upsert), so concurrent serverless
 * instances share counters without races. Expired buckets are reused when a
 * new window starts and cleaned up by the TTL index.
 */
import "server-only";
import type { Document } from "mongodb";
import { RATE_LIMITS, type RateLimitScope } from "@/config/limits";
import { connectDB } from "@/lib/db/mongodb";
import { getServerEnv } from "@/lib/env.server";
import { AppError } from "@/lib/errors";
import { RateLimitModel } from "@/models/rate-limit";

/** Extra lifetime past the window so TTL cleanup never cuts an active window short. */
export const RATE_LIMIT_GRACE_MS = 60_000;
const MAX_KEY_LENGTH = 200;

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  count: number;
  resetAt: Date;
  retryAfterSeconds: number;
}

export class RateLimitExceededError extends AppError {
  readonly retryAfterSeconds: number;
  readonly resetAt: Date | null;

  constructor(retryAfterSeconds: number, resetAt: Date | null = null) {
    super("Too many requests. Please try again later.", {
      code: "RATE_LIMITED",
      status: 429,
    });
    this.name = "RateLimitExceededError";
    this.retryAfterSeconds = Math.max(1, Math.ceil(retryAfterSeconds));
    this.resetAt = resetAt;
  }
}

/** Build a namespaced limiter key (`contact:ip:<hash>`), enforcing model limits. */
export function buildRateLimitKey(...parts: Array<string | number>): string {
  const key = parts
    .map((part) => String(part).trim())
    .filter((part) => part.length > 0)
    .join(":");
  if (!key || key.length > MAX_KEY_LENGTH) {
    throw new Error("Rate limit key must be 1–200 characters");
  }
  return key;
}

interface RateLimitBucket {
  count: number;
  windowStart: Date;
  expiresAt: Date;
}

interface PipelineStage {
  $set: Record<string, unknown>;
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === 11000
  );
}

function bypassResult(scope: RateLimitScope, now: Date): RateLimitResult {
  const { limit, windowMs } = RATE_LIMITS[scope];
  return {
    allowed: true,
    limit,
    remaining: limit,
    count: 0,
    resetAt: new Date(now.getTime() + windowMs),
    retryAfterSeconds: 0,
  };
}

export interface CheckRateLimitOptions {
  /** Override the current time (tests). */
  now?: Date;
}

/**
 * Consume one unit from `scope`'s fixed window for `key`.
 * Returns the updated bucket; never throws on limit exceeded (callers decide).
 */
export async function checkRateLimit(
  scope: RateLimitScope,
  key: string,
  options: CheckRateLimitOptions = {},
): Promise<RateLimitResult> {
  const config = RATE_LIMITS[scope];
  const now = options.now ?? new Date();

  if (!key || key.length > MAX_KEY_LENGTH) {
    throw new Error("Rate limit key must be 1–200 characters");
  }

  const env = getServerEnv();
  if (env.NODE_ENV !== "production" && env.RATE_LIMIT_BYPASS) {
    return bypassResult(scope, now);
  }

  await connectDB();

  const windowMs = config.windowMs;
  const cutoff = new Date(now.getTime() - windowMs);
  const expiredCondition = {
    $or: [{ $eq: [{ $type: "$windowStart" }, "missing"] }, { $lte: ["$windowStart", cutoff] }],
  };

  const pipeline: PipelineStage[] = [
    {
      $set: {
        count: {
          $cond: [expiredCondition, 1, { $add: [{ $ifNull: ["$count", 0] }, 1] }],
        },
        windowStart: { $cond: [expiredCondition, now, "$windowStart"] },
      },
    },
    {
      $set: {
        expiresAt: { $add: ["$windowStart", windowMs + RATE_LIMIT_GRACE_MS] },
      },
    },
  ];

  let document: Document | null = null;
  let lastError: unknown = null;

  // Two first-time upserts for the same key can race on the unique index;
  // the retry then finds the existing bucket and updates it atomically.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      document = await RateLimitModel.collection.findOneAndUpdate(
        { key },
        pipeline as unknown as Document[],
        { upsert: true, returnDocument: "after" },
      );
      lastError = null;
      break;
    } catch (error) {
      lastError = error;
      if (!isDuplicateKeyError(error)) break;
    }
  }

  if (!document && lastError) throw lastError;

  const bucket = (document ?? {
    count: 1,
    windowStart: now,
    expiresAt: new Date(now.getTime() + windowMs + RATE_LIMIT_GRACE_MS),
  }) as unknown as RateLimitBucket;

  const count = typeof bucket.count === "number" ? bucket.count : Number(bucket.count);
  const windowStart = bucket.windowStart instanceof Date ? bucket.windowStart : now;
  const resetAt = new Date(windowStart.getTime() + windowMs);
  const allowed = count <= config.limit;
  const retryAfterSeconds = allowed
    ? 0
    : Math.max(1, Math.ceil((resetAt.getTime() - now.getTime()) / 1000));

  return {
    allowed,
    limit: config.limit,
    remaining: Math.max(0, config.limit - count),
    count,
    resetAt,
    retryAfterSeconds,
  };
}

/** Consume a rate limit unit and throw a 429-ready AppError when exceeded. */
export async function assertRateLimit(
  scope: RateLimitScope,
  key: string,
  options: CheckRateLimitOptions = {},
): Promise<RateLimitResult> {
  const result = await checkRateLimit(scope, key, options);
  if (!result.allowed) {
    throw new RateLimitExceededError(result.retryAfterSeconds, result.resetAt);
  }
  return result;
}
