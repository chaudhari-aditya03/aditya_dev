/**
 * Shared MongoDB connection.
 *
 * The connection promise is cached on `globalThis` so hot reloads and warm
 * serverless invocations reuse one pool. Buffering is disabled so a missing
 * database fails fast instead of hanging requests; callers must `await connectDB()`
 * before running queries (feature services and queries own that call).
 */
import "server-only";
import mongoose from "mongoose";
import { getServerEnv } from "@/lib/env.server";
import { AppError } from "@/lib/errors";
import { ALL_MODELS } from "@/models";

interface MongooseCache {
  connection: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

const globalForMongoose = globalThis as typeof globalThis & {
  __adityadevMongoose?: MongooseCache;
};

const cache: MongooseCache = (globalForMongoose.__adityadevMongoose ??= {
  connection: null,
  promise: null,
});

export type DatabaseStatus =
  "disconnected" | "connected" | "connecting" | "disconnecting" | "unknown";

export const DATABASE_UNAVAILABLE_CODE = "DB_UNAVAILABLE";
export const DATABASE_UNAVAILABLE_MESSAGE =
  "The database is temporarily unavailable. Please try again shortly.";

/**
 * Remove connection strings and cap length so driver details can never leak
 * credentials into logs, API responses, or script output.
 */
function sanitizeErrorDetail(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  return raw
    .replace(/mongodb(?:\+srv)?:\/\/[^\s"'`]+/gi, "mongodb://<redacted>")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 240);
}

function errorSignal(error: unknown): string {
  const parts: string[] = [];
  if (error instanceof Error) {
    parts.push(error.name, error.message);
    const code = (error as { code?: unknown }).code;
    if (code !== undefined) parts.push(String(code));
    const cause = (error as { cause?: unknown }).cause;
    if (cause) parts.push(errorSignal(cause));
    const reason = (error as { reason?: unknown }).reason;
    if (reason) parts.push(errorSignal(reason));
  } else {
    parts.push(String(error));
  }
  return parts.join(" ");
}

/**
 * Translate connection failures into an understandable, safe message.
 * Never echoes raw URIs or credentials.
 */
export function describeDatabaseError(error: unknown): string {
  if (
    error instanceof Error &&
    error.message.startsWith("Invalid server environment configuration")
  ) {
    return `Database configuration is invalid — ${error.message}`;
  }

  const signal = errorSignal(error);
  const normalized = signal.toLowerCase();

  if (
    normalized.includes("authentication failed") ||
    normalized.includes("bad auth") ||
    normalized.includes("code: 18") ||
    /\bcode 18\b/.test(normalized)
  ) {
    return "MongoDB authentication failed. Check the database username and password in MONGODB_URI.";
  }

  if (
    normalized.includes("enotfound") ||
    normalized.includes("eai_again") ||
    normalized.includes("getaddrinfo")
  ) {
    return "Could not resolve the MongoDB host. Check MONGODB_URI and your DNS or network connection.";
  }

  if (
    normalized.includes("econnrefused") ||
    normalized.includes("connection refused") ||
    normalized.includes("connect econnrefused")
  ) {
    return "Could not reach MongoDB — connection refused. Is the database running? Start it with `npm run db:up` (Docker) or point MONGODB_URI at a reachable MongoDB Atlas cluster.";
  }

  if (
    normalized.includes("mongoserverselectionerror") ||
    normalized.includes("serverselection") ||
    normalized.includes("timed out") ||
    normalized.includes("etimedout")
  ) {
    return "MongoDB connection timed out. Check that the database is running, that MONGODB_URI is correct, and that your network or Atlas IP allowlist permits this host.";
  }

  if (
    normalized.includes("mongoParseError".toLowerCase()) ||
    normalized.includes("invalid connection string") ||
    normalized.includes("must be a string")
  ) {
    return "MONGODB_URI is not a valid MongoDB connection string.";
  }

  if (normalized.includes("econnreset") || normalized.includes("socket")) {
    return "The MongoDB connection was interrupted. Check network stability and retry.";
  }

  return "Could not connect to MongoDB. Check MONGODB_URI, your network connection, and that the database is running.";
}

/** Wrap a connection failure as a typed, safe-to-log application error. */
export function toDatabaseConnectionError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  const detail = sanitizeErrorDetail(error);
  const message = describeDatabaseError(error);
  return new AppError(detail ? `${message} (${detail})` : message, {
    code: DATABASE_UNAVAILABLE_CODE,
    status: 503,
    cause: error,
  });
}

/** User-facing message for health endpoints/logs (no technical detail). */
export function toSafeDatabaseMessage(error: unknown): string {
  return describeDatabaseError(error);
}

/** Connect to MongoDB using validated server env. Safe to call repeatedly. */
export async function connectDB(): Promise<typeof mongoose> {
  if (cache.connection) return cache.connection;

  if (!cache.promise) {
    let env;
    try {
      env = getServerEnv();
    } catch (error) {
      throw toDatabaseConnectionError(error);
    }

    mongoose.set("sanitizeFilter", true);
    mongoose.set("strictQuery", true);

    cache.promise = mongoose
      .connect(env.MONGODB_URI, {
        dbName: env.MONGODB_DB_NAME,
        bufferCommands: false,
        maxPoolSize: 10,
        minPoolSize: 0,
        serverSelectionTimeoutMS: 5_000,
        connectTimeoutMS: 10_000,
        // Production runs `npm run db:indexes`; development builds indexes lazily.
        autoIndex: env.NODE_ENV !== "production",
      })
      .then((instance) => {
        cache.connection = instance;
        return instance;
      })
      .catch((error: unknown) => {
        // Allow a later call to retry after a transient failure.
        cache.promise = null;
        throw toDatabaseConnectionError(error);
      });
  }

  return cache.promise;
}

/** Close the shared connection and clear the cache (scripts, tests, shutdown). */
export async function disconnectDB(): Promise<void> {
  if (cache.connection) {
    await cache.connection.disconnect();
  }
  cache.connection = null;
  cache.promise = null;
}

/** Readable connection state for health checks and diagnostics. */
export function getDatabaseStatus(): DatabaseStatus {
  const states: Record<number, DatabaseStatus> = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };
  return states[mongoose.connection.readyState] ?? "unknown";
}

export interface DatabaseHealth {
  ok: boolean;
  status: DatabaseStatus;
  latencyMs: number | null;
  error: string | null;
}

/**
 * Liveness/readiness check used by `/api/health` and `npm run db:ping`.
 * Never throws; failure includes a safe explanation with no credentials.
 */
export async function checkDatabaseHealth(): Promise<DatabaseHealth> {
  const startedAt = performance.now();

  try {
    const instance = await connectDB();
    const db = instance.connection.db;
    if (!db) {
      return {
        ok: false,
        status: getDatabaseStatus(),
        latencyMs: null,
        error: "MongoDB connected without an active database handle.",
      };
    }

    await db.admin().ping();
    return {
      ok: true,
      status: getDatabaseStatus(),
      latencyMs: Math.round(performance.now() - startedAt),
      error: null,
    };
  } catch (error) {
    return {
      ok: false,
      status: getDatabaseStatus(),
      latencyMs: null,
      error: toSafeDatabaseMessage(error),
    };
  }
}

/** Ping MongoDB or throw a typed error with a readable message. */
export async function pingDatabase(): Promise<{ latencyMs: number; database: string }> {
  const startedAt = performance.now();
  const instance = await connectDB();
  const db = instance.connection.db;
  if (!db) {
    throw new AppError("MongoDB connected without an active database handle.", {
      code: DATABASE_UNAVAILABLE_CODE,
      status: 503,
    });
  }

  try {
    await db.admin().ping();
  } catch (error) {
    throw toDatabaseConnectionError(error);
  }

  return {
    latencyMs: Math.round(performance.now() - startedAt),
    database: instance.connection.name,
  };
}

export interface IndexSyncSummary {
  models: number;
  indexes: number;
  perModel: Record<string, number>;
}

/**
 * Ensure every model's declared indexes exist without dropping anything.
 * Non-destructive (`createIndexes()`), safe to rerun before launch or in CI.
 */
export async function syncAllIndexes(
  models: readonly mongoose.Model<never>[] = ALL_MODELS as unknown as readonly mongoose.Model<never>[],
): Promise<IndexSyncSummary> {
  await connectDB();

  const perModel: Record<string, number> = {};
  let indexes = 0;

  for (const model of models) {
    await model.createIndexes();
    const declared = model.schema.indexes().length;
    perModel[model.modelName] = declared;
    indexes += declared;
  }

  return { models: models.length, indexes, perModel };
}
