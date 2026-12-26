import "server-only";
import { connectDB } from "@/lib/db/mongodb";
import { getServerEnv } from "@/lib/env.server";
import { AppError } from "@/lib/errors";
import { buildRateLimitKey, checkRateLimit } from "@/lib/rate-limit";
import { hashEmailAddress, hashIpAddress, normalizeUserAgent } from "@/lib/security/request";
import { isValidEmail } from "@/lib/validation/rules";
import { LOGIN_LOCKOUT_MS, LOGIN_MAX_FAILED_ATTEMPTS } from "@/config/auth";
import { AdminUserModel, type AdminRole } from "@/models/admin-user";
import { recordAuditEvent } from "./audit";
import { hashPassword, validatePasswordStrength, verifyPasswordConstantTime } from "./password";
import {
  createSession,
  revokeAllSessionsForAdmin,
  revokeSessionByToken,
  toAuthenticatedAdmin,
  type AuthenticatedAdmin,
} from "./session";

export const GENERIC_LOGIN_ERROR = "Invalid email or password.";
export const LOGIN_RATE_LIMITED_MESSAGE = "Too many login attempts. Please try again later.";

export interface AdminAccountDTO {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
}

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

function assertValidEmail(email: string): string {
  const normalized = normalizeEmail(email);
  if (!isValidEmail(normalized)) {
    throw new AppError("Enter a valid email address.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }
  return normalized;
}

function assertValidName(name: string | undefined): string {
  const value = (name ?? "Aditya").trim();
  if (value.length < 2 || value.length > 80) {
    throw new AppError("Name must be between 2 and 80 characters.", {
      code: "VALIDATION_ERROR",
      status: 400,
    });
  }
  return value;
}

function assertStrongPassword(password: string, email: string): void {
  const policy = validatePasswordStrength(password, { email });
  if (!policy.ok) {
    throw new AppError(policy.errors.join(" "), {
      code: "WEAK_PASSWORD",
      status: 400,
    });
  }
}

function toAccountDTO(user: {
  _id: unknown;
  name: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
}): AdminAccountDTO {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
  };
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === 11000
  );
}

export interface CreateAdminAccountInput {
  name?: string;
  email: string;
  password: string;
  role?: AdminRole;
}

/** Create the initial owner (or an additional admin) from the trusted CLI only. */
export async function createAdminAccount(input: CreateAdminAccountInput): Promise<AdminAccountDTO> {
  const email = assertValidEmail(input.email);
  const name = assertValidName(input.name);
  const role: AdminRole = input.role === "admin" ? "admin" : "owner";
  assertStrongPassword(input.password, email);

  await connectDB();

  if (await AdminUserModel.exists({ email })) {
    throw new AppError("An admin account with this email already exists.", {
      code: "EMAIL_IN_USE",
      status: 409,
    });
  }

  const passwordHash = await hashPassword(input.password, { email });
  const now = new Date();

  try {
    const created = await AdminUserModel.create({
      name,
      email,
      passwordHash,
      role,
      isActive: true,
      passwordChangedAt: now,
    });

    await recordAuditEvent({
      adminUserId: created._id.toString(),
      actorEmail: email,
      action: "create",
      resource: "admin",
      resourceId: created._id.toString(),
      summary: `Created admin account for ${email}`,
    });

    return toAccountDTO(created);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError("An admin account with this email already exists.", {
        code: "EMAIL_IN_USE",
        status: 409,
      });
    }
    throw error;
  }
}

export interface ResetAdminPasswordInput {
  email: string;
  newPassword: string;
}

/**
 * Local recovery/rotation: replace the password hash, unlock the account,
 * revoke every session, and record an audit entry (no secrets logged).
 */
export async function resetAdminPassword(input: ResetAdminPasswordInput): Promise<AdminAccountDTO> {
  const email = assertValidEmail(input.email);
  assertStrongPassword(input.newPassword, email);

  await connectDB();

  const user = await AdminUserModel.findOne({ email }).lean();
  if (!user) {
    throw new AppError("No admin account found for this email.", {
      code: "ADMIN_NOT_FOUND",
      status: 404,
    });
  }

  const passwordHash = await hashPassword(input.newPassword, { email });
  const now = new Date();

  await AdminUserModel.updateOne(
    { _id: user._id },
    {
      $set: {
        passwordHash,
        passwordChangedAt: now,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    },
  );

  const revoked = await revokeAllSessionsForAdmin(user._id, { now });

  await recordAuditEvent({
    adminUserId: user._id.toString(),
    actorEmail: user.email,
    action: "password_change",
    resource: "admin",
    resourceId: user._id.toString(),
    summary: `Reset admin password and revoked ${revoked} active session(s)`,
  });

  return toAccountDTO(user);
}

export interface LoginInput {
  email: string;
  password: string;
  /** Raw client IP; hashed internally and never persisted in plaintext. */
  ip: string;
  userAgent?: string | null;
  now?: Date;
}

export type LoginFailureCode = "INVALID_CREDENTIALS" | "ACCOUNT_LOCKED" | "RATE_LIMITED";

export type LoginResult =
  | {
      ok: true;
      token: string;
      expiresAt: Date;
      admin: AuthenticatedAdmin;
    }
  | {
      ok: false;
      code: LoginFailureCode;
      message: string;
      retryAfterSeconds?: number;
    };

/**
 * Authenticate an admin: consume IP + IP/email rate limits, enforce account
 * lockout, verify Argon2id hash (constant-time flow even for unknown emails),
 * reset counters on success, create a revocable session, and audit logins.
 */
export async function loginAdmin(input: LoginInput): Promise<LoginResult> {
  const now = input.now ?? new Date();
  const email = normalizeEmail(input.email).slice(0, 254);
  const password = typeof input.password === "string" ? input.password : "";

  await connectDB();

  const env = getServerEnv();
  const ipHash = hashIpAddress(input.ip, env.IP_HASH_SECRET);
  const emailHash = hashEmailAddress(email, env.IP_HASH_SECRET);

  const ipLimit = await checkRateLimit("loginIp", buildRateLimitKey("login", "ip", ipHash), {
    now,
  });
  if (!ipLimit.allowed) {
    return {
      ok: false,
      code: "RATE_LIMITED",
      message: LOGIN_RATE_LIMITED_MESSAGE,
      retryAfterSeconds: ipLimit.retryAfterSeconds,
    };
  }

  const pairLimit = await checkRateLimit(
    "loginPair",
    buildRateLimitKey("login", "pair", ipHash, emailHash),
    { now },
  );
  if (!pairLimit.allowed) {
    return {
      ok: false,
      code: "RATE_LIMITED",
      message: LOGIN_RATE_LIMITED_MESSAGE,
      retryAfterSeconds: pairLimit.retryAfterSeconds,
    };
  }

  if (!isValidEmail(email)) {
    await verifyPasswordConstantTime(null, password);
    return { ok: false, code: "INVALID_CREDENTIALS", message: GENERIC_LOGIN_ERROR };
  }

  const user = await AdminUserModel.findOne({ email }).select("+passwordHash").lean();

  if (!user) {
    await verifyPasswordConstantTime(null, password);
    return { ok: false, code: "INVALID_CREDENTIALS", message: GENERIC_LOGIN_ERROR };
  }

  const lockedUntil = user.lockedUntil ? new Date(user.lockedUntil) : null;
  if (lockedUntil && lockedUntil.getTime() > now.getTime()) {
    return {
      ok: false,
      code: "ACCOUNT_LOCKED",
      message: GENERIC_LOGIN_ERROR,
      retryAfterSeconds: Math.max(1, Math.ceil((lockedUntil.getTime() - now.getTime()) / 1_000)),
    };
  }

  const lockExpired = lockedUntil !== null && lockedUntil.getTime() <= now.getTime();
  const passwordValid = await verifyPasswordConstantTime(user.passwordHash ?? null, password);

  if (!passwordValid || !user.isActive) {
    const previousAttempts = lockExpired ? 0 : (user.failedLoginAttempts ?? 0);
    const nextAttempts = previousAttempts + 1;
    const shouldLock = nextAttempts >= LOGIN_MAX_FAILED_ATTEMPTS;
    const nextLockedUntil = shouldLock ? new Date(now.getTime() + LOGIN_LOCKOUT_MS) : null;

    await AdminUserModel.updateOne(
      { _id: user._id },
      {
        $set: {
          failedLoginAttempts: shouldLock ? LOGIN_MAX_FAILED_ATTEMPTS : nextAttempts,
          lockedUntil: nextLockedUntil,
        },
      },
    );

    await recordAuditEvent({
      adminUserId: user._id.toString(),
      actorEmail: user.email,
      action: "login_failed",
      resource: "auth",
      resourceId: user._id.toString(),
      summary: shouldLock
        ? "Failed login attempt — account temporarily locked"
        : "Failed login attempt",
    });

    return { ok: false, code: "INVALID_CREDENTIALS", message: GENERIC_LOGIN_ERROR };
  }

  const userAgent = normalizeUserAgent(input.userAgent);

  await AdminUserModel.updateOne(
    { _id: user._id },
    {
      $set: {
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLoginAt: now,
      },
    },
  );

  const session = await createSession({
    adminUserId: user._id,
    ipHash,
    userAgent,
    now,
  });

  await recordAuditEvent({
    adminUserId: user._id.toString(),
    actorEmail: user.email,
    action: "login",
    resource: "auth",
    resourceId: session.sessionId,
    summary: "Admin signed in",
  });

  return {
    ok: true,
    token: session.token,
    expiresAt: session.expiresAt,
    admin: toAuthenticatedAdmin(user),
  };
}

export interface LogoutInput {
  token: string | null;
  now?: Date;
}

/** Revoke the current session and write a logout audit entry when one existed. */
export async function logoutAdmin(input: LogoutInput): Promise<{ revoked: boolean }> {
  const result = await revokeSessionByToken(input.token, input.now ?? new Date());

  if (result.revoked && result.admin) {
    await recordAuditEvent({
      adminUserId: result.admin.id,
      actorEmail: result.admin.email,
      action: "logout",
      resource: "auth",
      resourceId: result.sessionId,
      summary: "Admin signed out",
    });
  }

  return { revoked: result.revoked };
}

export interface ChangeAdminPasswordInput {
  adminId: string;
  currentPassword: string;
  newPassword: string;
  /** Session to keep alive (the one performing the change), when known. */
  exceptSessionId?: string | null;
}

/**
 * Authenticated password change: verifies the current password, enforces the
 * strength policy, revokes every OTHER session, and audits the change.
 */
export async function changeAdminPassword(
  input: ChangeAdminPasswordInput,
): Promise<AdminAccountDTO> {
  await connectDB();

  const user = await AdminUserModel.findById(input.adminId).select("+passwordHash").lean();
  if (!user) {
    throw new AppError("Admin account not found.", { code: "ADMIN_NOT_FOUND", status: 404 });
  }

  const currentValid = await verifyPasswordConstantTime(
    user.passwordHash ?? null,
    typeof input.currentPassword === "string" ? input.currentPassword : "",
  );
  if (!currentValid) {
    throw new AppError("Current password is incorrect.", {
      code: "INVALID_CREDENTIALS",
      status: 400,
    });
  }

  assertStrongPassword(input.newPassword, user.email);
  const passwordHash = await hashPassword(input.newPassword, { email: user.email });
  const now = new Date();

  await AdminUserModel.updateOne(
    { _id: user._id },
    {
      $set: {
        passwordHash,
        passwordChangedAt: now,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    },
  );

  const revoked = await revokeAllSessionsForAdmin(user._id, {
    exceptSessionId: input.exceptSessionId ?? undefined,
    now,
  });

  await recordAuditEvent({
    adminUserId: user._id.toString(),
    actorEmail: user.email,
    action: "password_change",
    resource: "admin",
    resourceId: user._id.toString(),
    summary: `Changed password (revoked ${revoked} other session(s))`,
  });

  return toAccountDTO(user);
}
