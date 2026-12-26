import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import { dropTestDatabase, startTestMongo, type TestMongo } from "../helpers/mongo";

const mocks = vi.hoisted(() => ({ cookieToken: undefined as string | undefined }));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === "aditya_admin_session" && mocks.cookieToken !== undefined
        ? { name, value: mocks.cookieToken }
        : undefined,
  }),
}));

import {
  LOGIN_LOCKOUT_MS,
  LOGIN_MAX_FAILED_ATTEMPTS,
  SESSION_ABSOLUTE_TTL_MS,
  SESSION_IDLE_TIMEOUT_MS,
  SESSION_TOUCH_INTERVAL_MS,
} from "@/config/auth";
import {
  createAdminAccount,
  GENERIC_LOGIN_ERROR,
  LOGIN_RATE_LIMITED_MESSAGE,
  loginAdmin,
  logoutAdmin,
  resetAdminPassword,
} from "@/features/auth/service";
import {
  createSession,
  revokeAllSessionsForAdmin,
  revokeSessionByToken,
  validateSessionToken,
} from "@/features/auth/session";
import { hashSessionToken, isWellFormedSessionToken } from "@/features/auth/token";
import { getCurrentAdmin, requireAdmin, requireAdminSession } from "@/features/auth/require-admin";
import { AdminAuditLogModel } from "@/models/admin-audit-log";
import { AdminSessionModel } from "@/models/admin-session";
import { AdminUserModel } from "@/models/admin-user";
import { RateLimitModel } from "@/models/rate-limit";

let mongo: TestMongo;

const EMAIL = "owner@example.com";
const PASSWORD = "Correct-Horse-Battery-9";
const NEW_PASSWORD = "Fresh-Passphrase-42!";
const BASE_TIME = new Date("2026-03-01T10:00:00.000Z");

function at(offsetMs: number): Date {
  return new Date(BASE_TIME.getTime() + offsetMs);
}

async function createOwner() {
  return createAdminAccount({ name: "Owner", email: EMAIL, password: PASSWORD });
}

beforeAll(async () => {
  mongo = await startTestMongo("adityadev_auth_test");
});

afterAll(async () => {
  await mongo.stop();
});

beforeEach(async () => {
  mocks.cookieToken = undefined;
  await dropTestDatabase();
});

describe("admin account creation", () => {
  it("stores an Argon2id hash, normalizes email, and audits account creation", async () => {
    const admin = await createAdminAccount({
      name: "  Aditya  ",
      email: "  Owner@Example.COM ",
      password: PASSWORD,
    });

    expect(admin.email).toBe(EMAIL);
    expect(admin.role).toBe("owner");
    expect(admin.isActive).toBe(true);

    const raw = (await AdminUserModel.findById(admin.id).select("+passwordHash").lean()) as {
      passwordHash: string;
    } | null;
    expect(raw?.passwordHash.startsWith("$argon2id$")).toBe(true);
    expect(raw?.passwordHash).not.toContain(PASSWORD);
    expect(raw?.passwordHash.length).toBeGreaterThan(40);

    const audits = await AdminAuditLogModel.find().lean();
    expect(audits).toHaveLength(1);
    expect(audits[0]).toMatchObject({ action: "create", resource: "admin", actorEmail: EMAIL });
    expect(audits[0].summary).not.toContain(PASSWORD);
    expect(JSON.stringify(audits[0])).not.toContain("$argon2");
  });

  it("rejects duplicate emails, weak passwords, invalid emails, and bad names", async () => {
    await createOwner();

    await expect(
      createAdminAccount({ name: "Owner", email: "OWNER@example.com", password: PASSWORD }),
    ).rejects.toMatchObject({ code: "EMAIL_IN_USE", status: 409 });
    await expect(
      createAdminAccount({ name: "Owner", email: "second@example.com", password: "weak" }),
    ).rejects.toMatchObject({ code: "WEAK_PASSWORD", status: 400 });
    await expect(
      createAdminAccount({ name: "Owner", email: "not-an-email", password: PASSWORD }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR", status: 400 });
    await expect(
      createAdminAccount({ name: "A", email: "second@example.com", password: PASSWORD }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR", status: 400 });

    expect(await AdminUserModel.countDocuments()).toBe(1);
  });
});

describe("admin login", () => {
  it("creates a revocable session and stores only the token hash", async () => {
    await createOwner();

    const result = await loginAdmin({
      email: "  OWNER@example.com ",
      password: PASSWORD,
      ip: "203.0.113.20",
      userAgent: "Vitest Agent",
      now: BASE_TIME,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(isWellFormedSessionToken(result.token)).toBe(true);
    expect(result.expiresAt.getTime()).toBe(BASE_TIME.getTime() + SESSION_ABSOLUTE_TTL_MS);
    expect(result.admin).toMatchObject({ email: EMAIL, role: "owner" });

    const rawSession = await mongoose.connection.db!.collection("adminsessions").findOne({});
    expect(rawSession).toBeTruthy();
    expect(rawSession!.tokenHash).toBe(hashSessionToken(result.token));
    expect(JSON.stringify(rawSession)).not.toContain(result.token);
    expect(rawSession!.ipHash).toMatch(/^[0-9a-f]{64}$/);
    expect(rawSession!.userAgent).toBe("Vitest Agent");

    const defaultRead = await AdminSessionModel.findOne({}).lean();
    expect(defaultRead?.tokenHash).toBeUndefined();

    const user = await AdminUserModel.findOne({ email: EMAIL }).lean();
    expect(user?.lastLoginAt?.getTime()).toBe(BASE_TIME.getTime());
    expect(user?.failedLoginAttempts).toBe(0);

    const actions = (await AdminAuditLogModel.find().lean()).map((entry) => entry.action);
    expect(actions).toContain("create");
    expect(actions).toContain("login");
  });

  it("returns the same generic error for unknown emails, wrong passwords, and inactive accounts", async () => {
    const admin = await createOwner();

    const unknown = await loginAdmin({
      email: "nobody@example.com",
      password: PASSWORD,
      ip: "203.0.113.21",
      now: BASE_TIME,
    });
    expect(unknown).toMatchObject({
      ok: false,
      code: "INVALID_CREDENTIALS",
      message: GENERIC_LOGIN_ERROR,
    });

    const wrong = await loginAdmin({
      email: EMAIL,
      password: "Wrong-Password-99",
      ip: "203.0.113.22",
      now: BASE_TIME,
    });
    expect(wrong).toMatchObject({
      ok: false,
      code: "INVALID_CREDENTIALS",
      message: GENERIC_LOGIN_ERROR,
    });
    expect(wrong.ok === false && wrong.message).toBe("Invalid email or password.");

    await AdminUserModel.updateOne({ _id: admin.id }, { $set: { isActive: false } });
    const inactive = await loginAdmin({
      email: EMAIL,
      password: PASSWORD,
      ip: "203.0.113.23",
      now: BASE_TIME,
    });
    expect(inactive).toMatchObject({
      ok: false,
      code: "INVALID_CREDENTIALS",
      message: GENERIC_LOGIN_ERROR,
    });
    expect(await AdminSessionModel.countDocuments()).toBe(0);

    const failedAudits = await AdminAuditLogModel.find({ action: "login_failed" }).lean();
    // Known-account attempts are audited; unknown emails have no admin user to
    // attach the required audit reference to.
    expect(failedAudits).toHaveLength(2);
  });

  it("locks the account for 15 minutes after 5 failed attempts and recovers afterwards", async () => {
    await createOwner();

    for (let attempt = 0; attempt < LOGIN_MAX_FAILED_ATTEMPTS; attempt += 1) {
      const result = await loginAdmin({
        email: EMAIL,
        password: "Wrong-Password-99",
        ip: `198.51.100.${attempt + 1}`,
        now: BASE_TIME,
      });
      expect(result).toMatchObject({
        ok: false,
        code: "INVALID_CREDENTIALS",
        message: GENERIC_LOGIN_ERROR,
      });
    }

    const locked = await AdminUserModel.findOne({ email: EMAIL }).lean();
    expect(locked?.failedLoginAttempts).toBe(LOGIN_MAX_FAILED_ATTEMPTS);
    expect(locked?.lockedUntil?.getTime()).toBe(BASE_TIME.getTime() + LOGIN_LOCKOUT_MS);

    // Even the correct password is refused with the generic message while locked.
    const duringLock = await loginAdmin({
      email: EMAIL,
      password: PASSWORD,
      ip: "198.51.100.50",
      now: at(60_000),
    });
    expect(duringLock).toMatchObject({
      ok: false,
      code: "ACCOUNT_LOCKED",
      message: GENERIC_LOGIN_ERROR,
    });
    expect(duringLock.ok === false && duringLock.retryAfterSeconds).toBeGreaterThan(800);

    // After the lockout window a fresh attempt succeeds and clears the counters.
    const afterLock = await loginAdmin({
      email: EMAIL,
      password: PASSWORD,
      ip: "198.51.100.51",
      now: at(LOGIN_LOCKOUT_MS + 1_000),
    });
    expect(afterLock.ok).toBe(true);

    const cleared = await AdminUserModel.findOne({ email: EMAIL }).lean();
    expect(cleared?.failedLoginAttempts).toBe(0);
    expect(cleared?.lockedUntil).toBeNull();
  });

  it("rate limits repeated login attempts per IP/email pair and per IP", async () => {
    await createOwner();

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const result = await loginAdmin({
        email: "nobody@example.com",
        password: PASSWORD,
        ip: "203.0.113.30",
        now: BASE_TIME,
      });
      expect(result).toMatchObject({ ok: false, code: "INVALID_CREDENTIALS" });
    }

    const limited = await loginAdmin({
      email: "nobody@example.com",
      password: PASSWORD,
      ip: "203.0.113.30",
      now: BASE_TIME,
    });
    expect(limited).toMatchObject({
      ok: false,
      code: "RATE_LIMITED",
      message: LOGIN_RATE_LIMITED_MESSAGE,
    });
    expect(limited.ok === false && limited.retryAfterSeconds).toBeGreaterThan(0);

    // A different pair from the same IP still has budget.
    const otherPair = await loginAdmin({
      email: "someone-else@example.com",
      password: PASSWORD,
      ip: "203.0.113.30",
      now: BASE_TIME,
    });
    expect(otherPair).toMatchObject({ ok: false, code: "INVALID_CREDENTIALS" });

    // After the window expires the pair is allowed again.
    const afterWindow = await loginAdmin({
      email: "nobody@example.com",
      password: PASSWORD,
      ip: "203.0.113.30",
      now: at(15 * 60_000 + 1_000),
    });
    expect(afterWindow).toMatchObject({ ok: false, code: "INVALID_CREDENTIALS" });

    // Per-IP limit across distinct emails (20 per 15 minutes).
    const freshIp = "203.0.113.99";
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const result = await loginAdmin({
        email: `user-${attempt}@example.com`,
        password: PASSWORD,
        ip: freshIp,
        now: at(60 * 60_000),
      });
      expect(result).toMatchObject({ ok: false, code: "INVALID_CREDENTIALS" });
    }
    const ipLimited = await loginAdmin({
      email: "user-after@example.com",
      password: PASSWORD,
      ip: freshIp,
      now: at(60 * 60_000),
    });
    expect(ipLimited).toMatchObject({ ok: false, code: "RATE_LIMITED" });
  });
});

describe("sessions, expiry, and revocation", () => {
  it("enforces absolute expiry and idle timeout and marks expired sessions revoked", async () => {
    const owner = await createOwner();
    const session = await createSession({ adminUserId: owner.id, now: BASE_TIME });
    expect(session.expiresAt.getTime()).toBe(BASE_TIME.getTime() + SESSION_ABSOLUTE_TTL_MS);

    // Active within the idle window.
    const active = await validateSessionToken(session.token, {
      now: at(SESSION_IDLE_TIMEOUT_MS),
      touch: false,
    });
    expect(active?.admin.id).toBe(owner.id);

    // Idle beyond 4 hours without activity → invalid and revoked.
    const idle = await validateSessionToken(session.token, {
      now: at(SESSION_IDLE_TIMEOUT_MS + 1),
      touch: false,
    });
    expect(idle).toBeNull();
    let stored = await AdminSessionModel.findOne({}).lean();
    expect(stored?.revokedAt?.getTime()).toBe(at(SESSION_IDLE_TIMEOUT_MS + 1).getTime());

    // Fresh session: stay active via `lastUsedAt`, then hit the 12 h absolute limit.
    const second = await createSession({ adminUserId: owner.id, now: BASE_TIME });
    await AdminSessionModel.updateOne(
      { _id: second.sessionId },
      { $set: { lastUsedAt: at(SESSION_ABSOLUTE_TTL_MS - 1000) } },
    );
    const justBefore = await validateSessionToken(second.token, {
      now: at(SESSION_ABSOLUTE_TTL_MS - 1),
      touch: false,
    });
    expect(justBefore).not.toBeNull();

    const absolute = await validateSessionToken(second.token, {
      now: at(SESSION_ABSOLUTE_TTL_MS),
      touch: false,
    });
    expect(absolute).toBeNull();
    stored = await AdminSessionModel.findById(second.sessionId).lean();
    expect(stored?.revokedAt).not.toBeNull();
  });

  it("touches lastUsedAt at most once every 5 minutes", async () => {
    const owner = await createOwner();
    const session = await createSession({ adminUserId: owner.id, now: BASE_TIME });

    // Read raw lastUsedAt through the collection so model field selection cannot hide it.
    const read = async () =>
      (await mongoose.connection.db!.collection("adminsessions").findOne({
        _id: new mongoose.Types.ObjectId(session.sessionId),
      })) as unknown as { lastUsedAt: Date };

    await validateSessionToken(session.token, { now: at(4 * 60_000) });
    expect((await read()).lastUsedAt.getTime()).toBe(BASE_TIME.getTime());

    const touched = await validateSessionToken(session.token, {
      now: at(SESSION_TOUCH_INTERVAL_MS),
    });
    expect(touched?.lastUsedAt.getTime()).toBe(at(SESSION_TOUCH_INTERVAL_MS).getTime());
    expect((await read()).lastUsedAt.getTime()).toBe(at(SESSION_TOUCH_INTERVAL_MS).getTime());

    await validateSessionToken(session.token, { now: at(SESSION_TOUCH_INTERVAL_MS + 60_000) });
    expect((await read()).lastUsedAt.getTime()).toBe(at(SESSION_TOUCH_INTERVAL_MS).getTime());
  });

  it("rejects malformed, unknown, revoked, and deactivated-admin sessions", async () => {
    const owner = await createOwner();
    const session = await createSession({ adminUserId: owner.id, now: BASE_TIME });

    expect(await validateSessionToken(null, { now: BASE_TIME })).toBeNull();
    expect(await validateSessionToken("not-a-token", { now: BASE_TIME })).toBeNull();
    expect(await validateSessionToken("A".repeat(43), { now: BASE_TIME, touch: false })).toBeNull();

    const revoked = await revokeSessionByToken(session.token, at(60_000));
    expect(revoked.revoked).toBe(true);
    expect(revoked.admin?.id).toBe(owner.id);
    expect(await validateSessionToken(session.token, { now: at(60_001) })).toBeNull();

    // Revoking again is idempotent and reports not revoked.
    expect((await revokeSessionByToken(session.token, at(60_002))).revoked).toBe(false);
    expect((await revokeSessionByToken("invalid", at(60_002))).revoked).toBe(false);

    const second = await createSession({ adminUserId: owner.id, now: at(120_000) });
    await AdminUserModel.updateOne({ _id: owner.id }, { $set: { isActive: false } });
    expect(await validateSessionToken(second.token, { now: at(180_000) })).toBeNull();
    const stored = await AdminSessionModel.findById(second.sessionId).lean();
    expect(stored?.revokedAt).not.toBeNull();
  });

  it("logs out through the service and audits the logout once", async () => {
    await createOwner();
    const login = await loginAdmin({
      email: EMAIL,
      password: PASSWORD,
      ip: "203.0.113.40",
      now: BASE_TIME,
    });
    expect(login.ok).toBe(true);
    if (!login.ok) return;

    const first = await logoutAdmin({ token: login.token, now: at(1_000) });
    expect(first.revoked).toBe(true);
    const second = await logoutAdmin({ token: login.token, now: at(2_000) });
    expect(second.revoked).toBe(false);
    expect((await logoutAdmin({ token: null })).revoked).toBe(false);

    expect(await validateSessionToken(login.token, { now: at(3_000), touch: false })).toBeNull();
    expect(await AdminAuditLogModel.countDocuments({ action: "logout" })).toBe(1);
  });

  it("revokes all sessions for an admin except an optionally preserved current session", async () => {
    const owner = await createOwner();
    const a = await createSession({ adminUserId: owner.id, now: BASE_TIME });
    const b = await createSession({ adminUserId: owner.id, now: BASE_TIME });
    const c = await createSession({ adminUserId: owner.id, now: BASE_TIME });

    const revoked = await revokeAllSessionsForAdmin(owner.id, {
      exceptSessionId: b.sessionId,
      now: at(10_000),
    });
    expect(revoked).toBe(2);

    expect(await validateSessionToken(a.token, { now: at(20_000) })).toBeNull();
    expect(await validateSessionToken(b.token, { now: at(20_000) })).not.toBeNull();
    expect(await validateSessionToken(c.token, { now: at(20_000) })).toBeNull();

    expect(await revokeAllSessionsForAdmin(owner.id, { now: at(30_000) })).toBe(1);
  });

  it("resets passwords, unlocks accounts, revokes sessions, and audits the change", async () => {
    const owner = await createOwner();
    const login = await loginAdmin({
      email: EMAIL,
      password: PASSWORD,
      ip: "203.0.113.41",
      now: BASE_TIME,
    });
    expect(login.ok).toBe(true);
    if (!login.ok) return;

    await AdminUserModel.updateOne(
      { _id: owner.id },
      { $set: { failedLoginAttempts: 5, lockedUntil: at(LOGIN_LOCKOUT_MS) } },
    );

    await expect(resetAdminPassword({ email: EMAIL, newPassword: "weak" })).rejects.toMatchObject({
      code: "WEAK_PASSWORD",
    });
    await expect(
      resetAdminPassword({ email: "missing@example.com", newPassword: NEW_PASSWORD }),
    ).rejects.toMatchObject({ code: "ADMIN_NOT_FOUND", status: 404 });

    const reset = await resetAdminPassword({ email: EMAIL, newPassword: NEW_PASSWORD });
    expect(reset.email).toBe(EMAIL);

    const user = (await AdminUserModel.findById(owner.id).select("+passwordHash").lean()) as {
      passwordHash: string;
      failedLoginAttempts: number;
      lockedUntil: Date | null;
    };
    expect(user.passwordHash.startsWith("$argon2id$")).toBe(true);
    expect(user.failedLoginAttempts).toBe(0);
    expect(user.lockedUntil).toBeNull();

    expect(await validateSessionToken(login.token, { now: at(5_000) })).toBeNull();

    const oldLogin = await loginAdmin({
      email: EMAIL,
      password: PASSWORD,
      ip: "203.0.113.42",
      now: at(10_000),
    });
    expect(oldLogin).toMatchObject({ ok: false, code: "INVALID_CREDENTIALS" });

    const newLogin = await loginAdmin({
      email: EMAIL,
      password: NEW_PASSWORD,
      ip: "203.0.113.43",
      now: at(20_000),
    });
    expect(newLogin.ok).toBe(true);
    expect(await AdminAuditLogModel.countDocuments({ action: "password_change" })).toBe(1);
  });
});

describe("server-side authorization helpers", () => {
  it("resolves the admin from a valid cookie and rejects missing or invalid sessions", async () => {
    const owner = await createOwner();

    expect(await getCurrentAdmin()).toBeNull();
    await expect(requireAdmin()).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 401 });
    await expect(requireAdminSession()).rejects.toMatchObject({ status: 401 });

    mocks.cookieToken = "invalid-token-value-that-is-not-well-formed";
    expect(await getCurrentAdmin()).toBeNull();

    const session = await createSession({ adminUserId: owner.id });
    mocks.cookieToken = session.token;

    const current = await getCurrentAdmin();
    expect(current).toMatchObject({ id: owner.id, email: EMAIL, role: "owner" });
    const required = await requireAdmin();
    expect(required?.id).toBe(owner.id);
    const context = await requireAdminSession();
    expect(context.sessionId).toBe(session.sessionId);

    // Revoked tokens are rejected even though the cookie is still present.
    await revokeSessionByToken(session.token);
    expect(await getCurrentAdmin()).toBeNull();
  });
});

describe("login rate limit buckets", () => {
  it("creates RateLimit documents with expiry for login attempts", async () => {
    await loginAdmin({
      email: "nobody@example.com",
      password: PASSWORD,
      ip: "203.0.113.50",
      now: BASE_TIME,
    });
    const buckets = await RateLimitModel.find().lean();
    expect(buckets.length).toBe(2);
    expect(buckets.every((bucket) => bucket.count === 1)).toBe(true);
    expect(buckets.every((bucket) => bucket.expiresAt.getTime() > BASE_TIME.getTime())).toBe(true);
    expect(buckets.some((bucket) => bucket.key.startsWith("login:ip:"))).toBe(true);
    expect(buckets.some((bucket) => bucket.key.startsWith("login:pair:"))).toBe(true);
  });
});
