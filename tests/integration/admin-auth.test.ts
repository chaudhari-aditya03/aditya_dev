import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { dropTestDatabase, startTestMongo, type TestMongo } from "../helpers/mongo";
import { runSeed } from "../../scripts/seed/run";
import {
  changeAdminPassword,
  createAdminAccount,
  loginAdmin,
  logoutAdmin,
} from "@/features/auth/service";
import { validateSessionToken } from "@/features/auth/session";

let mongo: TestMongo;

const EMAIL = "boss@example.com";
const PASSWORD = "Correct-Horse-2026!";

beforeAll(async () => {
  mongo = await startTestMongo("adityadev_admin_auth_test");
});

afterAll(async () => {
  await mongo.stop();
});

beforeEach(async () => {
  await dropTestDatabase();
  await runSeed();
  await createAdminAccount({ name: "Boss", email: EMAIL, password: PASSWORD });
});

describe("admin auth service", () => {
  it("logs in with correct credentials and validates the session", async () => {
    const result = await loginAdmin({ email: EMAIL, password: PASSWORD, ip: "127.0.0.1" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.admin.email).toBe(EMAIL);
    expect(result.expiresAt.getTime()).toBeGreaterThan(Date.now());

    const session = await validateSessionToken(result.token);
    expect(session?.admin.email).toBe(EMAIL);
  });

  it("rejects wrong passwords and unknown emails with the generic error", async () => {
    const wrong = await loginAdmin({
      email: EMAIL,
      password: "Wrong-Password-1!",
      ip: "127.0.0.1",
    });
    expect(wrong.ok).toBe(false);
    if (!wrong.ok) {
      expect(wrong.code).toBe("INVALID_CREDENTIALS");
      expect(wrong.message).toBe("Invalid email or password.");
    }

    const unknown = await loginAdmin({
      email: "ghost@example.com",
      password: PASSWORD,
      ip: "127.0.0.1",
    });
    expect(unknown.ok).toBe(false);
    if (!unknown.ok) expect(unknown.code).toBe("INVALID_CREDENTIALS");
  });

  it("locks the account after repeated failures", async () => {
    for (let i = 0; i < 5; i += 1) {
      const attempt = await loginAdmin({
        email: EMAIL,
        password: "Wrong-Password-1!",
        ip: "127.0.0.1",
      });
      expect(attempt.ok).toBe(false);
    }
    const locked = await loginAdmin({ email: EMAIL, password: PASSWORD, ip: "127.0.0.1" });
    expect(locked.ok).toBe(false);
    // The pair rate limit (5/15min) and the account lockout both trip here;
    // either rejection code proves the correct password no longer works.
    if (!locked.ok) expect(["ACCOUNT_LOCKED", "RATE_LIMITED"]).toContain(locked.code);

    const { AdminUserModel } = await import("@/models/admin-user");
    const user = await AdminUserModel.findOne({ email: EMAIL }).lean();
    expect(user?.lockedUntil ? new Date(user.lockedUntil).getTime() : 0).toBeGreaterThan(
      Date.now(),
    );
  });

  it("revokes the session on logout", async () => {
    const login = await loginAdmin({ email: EMAIL, password: PASSWORD, ip: "127.0.0.1" });
    expect(login.ok).toBe(true);
    if (!login.ok) return;

    expect(await validateSessionToken(login.token)).not.toBeNull();
    const loggedOut = await logoutAdmin({ token: login.token });
    expect(loggedOut.revoked).toBe(true);
    expect(await validateSessionToken(login.token)).toBeNull();
  });

  it("changes password only with the current one and revokes other sessions", async () => {
    const first = await loginAdmin({ email: EMAIL, password: PASSWORD, ip: "127.0.0.1" });
    const second = await loginAdmin({ email: EMAIL, password: PASSWORD, ip: "127.0.0.1" });
    expect(first.ok && second.ok).toBe(true);
    if (!first.ok || !second.ok) return;

    const firstSession = await validateSessionToken(first.token);
    expect(firstSession).not.toBeNull();
    if (!firstSession) return;

    await expect(
      changeAdminPassword({
        adminId: firstSession.admin.id,
        currentPassword: "not-the-password-1!",
        newPassword: "Brand-New-Pass-2026!",
        exceptSessionId: firstSession.sessionId,
      }),
    ).rejects.toThrow(/Current password/);

    await changeAdminPassword({
      adminId: firstSession.admin.id,
      currentPassword: PASSWORD,
      newPassword: "Brand-New-Pass-2026!",
      exceptSessionId: firstSession.sessionId,
    });

    // Current session survives; the other session is revoked.
    expect(await validateSessionToken(first.token)).not.toBeNull();
    expect(await validateSessionToken(second.token)).toBeNull();

    // Old password no longer works; the new one does.
    const oldLogin = await loginAdmin({ email: EMAIL, password: PASSWORD, ip: "127.0.0.1" });
    expect(oldLogin.ok).toBe(false);
    const newLogin = await loginAdmin({
      email: EMAIL,
      password: "Brand-New-Pass-2026!",
      ip: "127.0.0.1",
    });
    expect(newLogin.ok).toBe(true);
  });

  it("enforces the password policy on creation", async () => {
    await expect(
      createAdminAccount({ name: "Weak", email: "weak@example.com", password: "short" }),
    ).rejects.toThrow();
    await expect(
      createAdminAccount({ name: "Weak", email: "weak@example.com", password: "alllowercase1" }),
    ).rejects.toThrow();
  });
});
