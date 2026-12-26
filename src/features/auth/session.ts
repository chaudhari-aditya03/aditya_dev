import "server-only";
import mongoose, { Types } from "mongoose";
import {
  SESSION_ABSOLUTE_TTL_MS,
  SESSION_IDLE_TIMEOUT_MS,
  SESSION_TOUCH_INTERVAL_MS,
} from "@/config/auth";
import { connectDB } from "@/lib/db/mongodb";
import { AdminSessionModel } from "@/models/admin-session";
import { AdminUserModel } from "@/models/admin-user";
import { generateSessionToken, hashSessionToken, isWellFormedSessionToken } from "./token";

export type { AdminRole } from "@/models/admin-user";

export interface AuthenticatedAdmin {
  id: string;
  name: string;
  email: string;
  role: "owner" | "admin";
}

export interface SessionContext {
  admin: AuthenticatedAdmin;
  sessionId: string;
  expiresAt: Date;
  lastUsedAt: Date;
}

export function toAuthenticatedAdmin(user: {
  _id: Types.ObjectId | string;
  name: string;
  email: string;
  role: "owner" | "admin";
}): AuthenticatedAdmin {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export interface CreateSessionInput {
  adminUserId: Types.ObjectId | string;
  ipHash?: string | null;
  userAgent?: string | null;
  now?: Date;
  /** Override for tests; application sessions always use the 12 h default. */
  ttlMs?: number;
}

/** Issue a new DB-backed session. The raw token is returned once and never stored. */
export async function createSession(input: CreateSessionInput): Promise<{
  sessionId: string;
  token: string;
  expiresAt: Date;
}> {
  await connectDB();

  const now = input.now ?? new Date();
  const expiresAt = new Date(now.getTime() + (input.ttlMs ?? SESSION_ABSOLUTE_TTL_MS));
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);

  const session = await AdminSessionModel.create({
    adminUserId: input.adminUserId,
    tokenHash,
    expiresAt,
    lastUsedAt: now,
    ipHash: input.ipHash ?? null,
    userAgent: input.userAgent ? input.userAgent.slice(0, 300) : null,
  });

  return { sessionId: session._id.toString(), token, expiresAt };
}

export interface ValidateSessionOptions {
  now?: Date;
  /** Set false to check validity without throttled `lastUsedAt` updates. */
  touch?: boolean;
}

/**
 * Authoritative session validation: token format → SHA-256 lookup → not
 * revoked → absolute expiry → 4 h idle timeout → active admin. Throttles
 * `lastUsedAt` writes to once per 5 minutes.
 */
export async function validateSessionToken(
  token: string | null | undefined,
  options: ValidateSessionOptions = {},
): Promise<SessionContext | null> {
  if (!isWellFormedSessionToken(token)) return null;

  await connectDB();

  const now = options.now ?? new Date();
  const tokenHash = hashSessionToken(token);
  const session = await AdminSessionModel.findOne({ tokenHash }).lean();
  if (!session) return null;
  if (session.revokedAt != null) return null;

  const expiresAt = new Date(session.expiresAt);
  const lastUsedAt = new Date(session.lastUsedAt);
  const idleExpired = now.getTime() - lastUsedAt.getTime() > SESSION_IDLE_TIMEOUT_MS;
  const absoluteExpired = expiresAt.getTime() <= now.getTime();

  if (absoluteExpired || idleExpired) {
    await AdminSessionModel.updateOne(
      { _id: session._id, revokedAt: null },
      { $set: { revokedAt: now } },
    );
    return null;
  }

  const admin = await AdminUserModel.findOne({
    _id: session.adminUserId,
    isActive: true,
  }).lean();

  if (!admin) {
    await AdminSessionModel.updateOne(
      { _id: session._id, revokedAt: null },
      { $set: { revokedAt: now } },
    );
    return null;
  }

  let nextLastUsedAt = lastUsedAt;
  if (
    options.touch !== false &&
    now.getTime() - lastUsedAt.getTime() >= SESSION_TOUCH_INTERVAL_MS
  ) {
    await AdminSessionModel.updateOne(
      { _id: session._id, revokedAt: null },
      { $set: { lastUsedAt: now } },
    );
    nextLastUsedAt = now;
  }

  return {
    admin: toAuthenticatedAdmin(admin),
    sessionId: session._id.toString(),
    expiresAt,
    lastUsedAt: nextLastUsedAt,
  };
}

export interface RevokeSessionResult {
  revoked: boolean;
  admin: AuthenticatedAdmin | null;
  sessionId: string | null;
}

/** Revoke a session by raw token (logout). Idempotent for invalid tokens. */
export async function revokeSessionByToken(
  token: string | null | undefined,
  now: Date = new Date(),
): Promise<RevokeSessionResult> {
  if (!isWellFormedSessionToken(token)) {
    return { revoked: false, admin: null, sessionId: null };
  }

  await connectDB();

  const session = await AdminSessionModel.findOne({ tokenHash: hashSessionToken(token) }).lean();
  if (!session) return { revoked: false, admin: null, sessionId: null };

  const admin = await AdminUserModel.findById(session.adminUserId).lean();
  const result = await AdminSessionModel.updateOne(
    { _id: session._id, revokedAt: null },
    { $set: { revokedAt: now } },
  );

  return {
    revoked: result.modifiedCount > 0,
    admin: admin ? toAuthenticatedAdmin(admin) : null,
    sessionId: session._id.toString(),
  };
}

/** Revoke every active session for an admin (password change / security action). */
export async function revokeAllSessionsForAdmin(
  adminUserId: Types.ObjectId | string,
  options: { exceptSessionId?: string; now?: Date } = {},
): Promise<number> {
  await connectDB();

  const now = options.now ?? new Date();
  const filter: Record<string, unknown> = {
    adminUserId,
    revokedAt: null,
  };

  if (options.exceptSessionId && Types.ObjectId.isValid(options.exceptSessionId)) {
    filter._id = mongoose.trusted({ $ne: new Types.ObjectId(options.exceptSessionId) });
  }

  const result = await AdminSessionModel.updateMany(filter, { $set: { revokedAt: now } });
  return result.modifiedCount;
}
