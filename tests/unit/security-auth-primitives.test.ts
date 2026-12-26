import { describe, expect, it } from "vitest";

process.env.MONGODB_URI ??= "mongodb://127.0.0.1:27017/adityadev_test";
process.env.MONGODB_DB_NAME ??= "adityadev_test";
process.env.IP_HASH_SECRET ??= "test-only-ip-hash-secret-0123456789abcdef0123456789";

import { assertSameOrigin, isSameOriginRequest, normalizeOrigin } from "@/lib/security/origin";
import {
  getRequestMetadata,
  hashEmailAddress,
  hashIpAddress,
  hashWithSecret,
  normalizeUserAgent,
} from "@/lib/security/request";
import {
  countLinks,
  evaluateFormTiming,
  evaluateSpamSignals,
  isHoneypotFilled,
} from "@/lib/security/spam";
import { verifyTurnstileToken } from "@/lib/security/turnstile";
import { extractClientIp, normalizeIpCandidate } from "@/lib/rate-limit/client-ip";
import { buildRateLimitKey } from "@/lib/rate-limit";
import {
  ARGON2_OPTIONS,
  hashPassword,
  validatePasswordStrength,
  verifyPassword,
  verifyPasswordConstantTime,
} from "@/features/auth/password";
import {
  generateSessionToken,
  hashSessionToken,
  isWellFormedSessionToken,
} from "@/features/auth/token";
import {
  buildClearedSessionCookieOptions,
  buildSessionCookieOptions,
} from "@/features/auth/cookies";
import { SESSION_COOKIE_NAME } from "@/config/auth";

describe("same-origin protection", () => {
  const siteUrl = "https://adityadev.example";

  it("normalizes origins and rejects malformed values", () => {
    expect(normalizeOrigin("https://Example.com/path?x=1")).toBe("https://example.com");
    expect(normalizeOrigin("http://localhost:3000")).toBe("http://localhost:3000");
    expect(normalizeOrigin("null")).toBeNull();
    expect(normalizeOrigin("ftp://example.com")).toBeNull();
    expect(normalizeOrigin("https://user:pass@example.com")).toBeNull();
    expect(normalizeOrigin("not a url")).toBeNull();
  });

  it("accepts only exact matching Origin headers", () => {
    const make = (origin?: string, url = "https://adityadev.example/api/admin/auth/login") =>
      new Request(url, {
        method: "POST",
        headers: origin === undefined ? {} : { origin },
      });

    expect(isSameOriginRequest(make("https://adityadev.example"), { siteUrl })).toBe(true);
    expect(
      isSameOriginRequest(make("https://adityadev.example", "http://localhost:3000/x"), {
        siteUrl,
      }),
    ).toBe(true);
    expect(isSameOriginRequest(make(undefined), { siteUrl })).toBe(false);
    expect(isSameOriginRequest(make("null"), { siteUrl })).toBe(false);
    expect(isSameOriginRequest(make("https://evil.example"), { siteUrl })).toBe(false);
    expect(isSameOriginRequest(make("https://adityadev.example.evil.example"), { siteUrl })).toBe(
      false,
    );
    // Origin header with a trailing slash / path is not a bare origin.
    expect(isSameOriginRequest(make("https://adityadev.example/"), { siteUrl })).toBe(false);
    expect(
      isSameOriginRequest(make("https://preview.example"), {
        siteUrl,
        allowedOrigins: ["https://preview.example"],
      }),
    ).toBe(true);
  });

  it("assertSameOrigin throws a 403 AppError with a stable code", () => {
    expect(() =>
      assertSameOrigin(new Request("https://adityadev.example/api", { method: "POST" }), {
        siteUrl,
      }),
    ).toThrowError(/origin could not be verified/i);
    try {
      assertSameOrigin(new Request("https://adityadev.example/api", { method: "POST" }), {
        siteUrl,
      });
    } catch (error) {
      expect(error).toMatchObject({ code: "FORBIDDEN_ORIGIN", status: 403 });
    }
    expect(() =>
      assertSameOrigin(
        new Request("https://adityadev.example/api", {
          method: "POST",
          headers: { origin: "https://adityadev.example" },
        }),
        { siteUrl },
      ),
    ).not.toThrow();
  });
});

describe("IP extraction and request hashing", () => {
  it("normalizes IP candidates and resolves client IPs according to proxy trust", () => {
    expect(normalizeIpCandidate("203.0.113.9")).toBe("203.0.113.9");
    expect(normalizeIpCandidate("203.0.113.9:443")).toBe("203.0.113.9");
    expect(normalizeIpCandidate("[2001:db8::1]:8080")).toBe("2001:db8::1");
    expect(normalizeIpCandidate("2001:db8::1%eth0")).toBe("2001:db8::1");
    expect(normalizeIpCandidate("garbage")).toBeNull();
    expect(normalizeIpCandidate("")).toBeNull();

    const headers = new Headers({
      "x-forwarded-for": "198.51.100.7, 10.0.0.1",
      "x-real-ip": "203.0.113.5",
    });
    expect(extractClientIp(headers, { trustProxy: true })).toBe("198.51.100.7");
    expect(extractClientIp(headers, { trustProxy: false })).toBe("203.0.113.5");
    expect(
      extractClientIp(new Headers({ "x-forwarded-for": "198.51.100.7" }), { trustProxy: false }),
    ).toBe("local");
    expect(
      extractClientIp(new Headers({ "x-forwarded-for": "not-an-ip, 203.0.113.9" }), {
        trustProxy: true,
      }),
    ).toBe("203.0.113.9");
  });

  it("hashes IP and email with a secret, deterministically and distinctly", () => {
    const secret = "test-secret-0123456789abcdef0123456789";
    const ipHash = hashIpAddress("203.0.113.5", secret);
    expect(ipHash).toMatch(/^[0-9a-f]{64}$/);
    expect(ipHash).toBe(hashIpAddress(" 203.0.113.5 ", secret));
    expect(ipHash).not.toBe(hashIpAddress("203.0.113.6", secret));
    expect(ipHash).not.toBe(hashIpAddress("203.0.113.5", `${secret}-other`));
    expect(hashEmailAddress(" Owner@Example.com ", secret)).toBe(
      hashEmailAddress("owner@example.com", secret),
    );
    expect(() => hashWithSecret("x", "")).toThrow();
  });

  it("normalizes user agents, strips control characters, and caps length", () => {
    expect(normalizeUserAgent(null)).toBeNull();
    expect(normalizeUserAgent("   ")).toBeNull();
    expect(normalizeUserAgent("Test\u0000 Agent\n")).toBe("Test Agent");
    expect(normalizeUserAgent("a".repeat(500))).toHaveLength(300);
    const request = new Request("https://adityadev.example/api/contact", {
      headers: { "user-agent": "Vitest Browser", "x-real-ip": "203.0.113.5" },
    });
    const meta = getRequestMetadata(request, { secret: "s".repeat(32) });
    expect(meta.ip).toBe("203.0.113.5");
    expect(meta.ipHash).toBe(hashIpAddress("203.0.113.5", "s".repeat(32)));
    expect(meta.userAgent).toBe("Vitest Browser");
  });
});

describe("spam heuristics", () => {
  const now = 1_700_000_100_000;

  it("detects a filled honeypot", () => {
    expect(isHoneypotFilled(null)).toBe(false);
    expect(isHoneypotFilled("   ")).toBe(false);
    expect(isHoneypotFilled("http://spam.example")).toBe(true);
    expect(isHoneypotFilled(1)).toBe(true);
  });

  it("evaluates form timing: missing, invalid, too fast, expired, ok", () => {
    expect(evaluateFormTiming(undefined, { now })).toEqual({ ok: false, reason: "missing" });
    expect(evaluateFormTiming("not-a-date", { now })).toEqual({ ok: false, reason: "invalid" });
    expect(evaluateFormTiming(now - 1_000, { now })).toMatchObject({
      ok: false,
      reason: "too_fast",
    });
    expect(evaluateFormTiming(now - 13 * 60 * 60 * 1_000, { now })).toMatchObject({
      ok: false,
      reason: "expired",
    });
    expect(evaluateFormTiming(now - 5_000, { now })).toMatchObject({ ok: true, elapsedMs: 5_000 });
    expect(evaluateFormTiming(now - 5_000, { now, minFillMs: 10_000 })).toMatchObject({
      ok: false,
      reason: "too_fast",
    });
  });

  it("counts links and combines signals", () => {
    expect(countLinks("see https://a.example and www.b.example and http://c.example")).toBe(3);
    expect(countLinks("no links")).toBe(0);
    expect(evaluateSpamSignals({ honeypot: "x", startedAt: now - 5_000, now })).toEqual({
      ok: false,
      reason: "honeypot",
    });
    expect(evaluateSpamSignals({ startedAt: now - 1_000, now })).toEqual({
      ok: false,
      reason: "too_fast",
    });
    expect(
      evaluateSpamSignals({
        startedAt: now - 5_000,
        now,
        text: "https://a.example https://b.example https://c.example https://d.example",
      }),
    ).toEqual({ ok: false, reason: "too_many_links" });
    expect(evaluateSpamSignals({ startedAt: now - 5_000, now, text: "hello" })).toEqual({
      ok: true,
    });
  });
});

describe("Turnstile verification", () => {
  it("skips verification when no secret is configured", async () => {
    await expect(verifyTurnstileToken("token", { secretKey: "" })).resolves.toEqual({
      success: true,
      skipped: true,
      errorCodes: [],
    });
  });

  it("fails closed on missing tokens, non-OK responses, network errors, and unsuccessful payloads", async () => {
    await expect(verifyTurnstileToken("", { secretKey: "secret" })).resolves.toEqual({
      success: false,
      skipped: false,
      errorCodes: ["missing-input-response"],
    });

    const okFetch = (async () =>
      new Response(JSON.stringify({ success: true }), { status: 200 })) as unknown as typeof fetch;
    await expect(
      verifyTurnstileToken("tok", { secretKey: "secret", fetchImpl: okFetch }),
    ).resolves.toEqual({
      success: true,
      skipped: false,
      errorCodes: [],
    });

    const failedFetch = (async () =>
      new Response(JSON.stringify({ success: false, "error-codes": ["invalid-input-response"] }), {
        status: 200,
      })) as unknown as typeof fetch;
    await expect(
      verifyTurnstileToken("tok", { secretKey: "secret", fetchImpl: failedFetch }),
    ).resolves.toEqual({ success: false, skipped: false, errorCodes: ["invalid-input-response"] });

    const httpErrorFetch = (async () =>
      new Response("nope", { status: 500 })) as unknown as typeof fetch;
    await expect(
      verifyTurnstileToken("tok", { secretKey: "secret", fetchImpl: httpErrorFetch }),
    ).resolves.toEqual({ success: false, skipped: false, errorCodes: ["verification-failed"] });

    const throwingFetch = (async () => {
      throw new Error("network down");
    }) as unknown as typeof fetch;
    await expect(
      verifyTurnstileToken("tok", { secretKey: "secret", fetchImpl: throwingFetch }),
    ).resolves.toEqual({ success: false, skipped: false, errorCodes: ["verification-failed"] });
  });
});

describe("Argon2id passwords and session tokens", () => {
  it("uses OWASP-baseline Argon2id parameters", () => {
    expect(ARGON2_OPTIONS.algorithm).toBe(2);
    expect(ARGON2_OPTIONS.memoryCost).toBeGreaterThanOrEqual(19 * 1024);
    expect(ARGON2_OPTIONS.timeCost).toBeGreaterThanOrEqual(2);
    expect(ARGON2_OPTIONS.parallelism).toBe(1);
  });

  it("enforces the password policy", () => {
    expect(validatePasswordStrength("Correct-Horse-Battery-9").ok).toBe(true);
    expect(validatePasswordStrength("short").ok).toBe(false);
    expect(validatePasswordStrength("onlylowercaseletters").ok).toBe(false);
    expect(validatePasswordStrength("AllLettersNoDigitsHere!").ok).toBe(true);
    expect(validatePasswordStrength("Owner-Email-Pass-9", { email: "owner@example.com" }).ok).toBe(
      false,
    );
    expect(
      validatePasswordStrength("Owner-Email-Pass-9", { email: "someone@example.com" }).ok,
    ).toBe(true);
    expect(validatePasswordStrength("Valid-Password-9\u0000").ok).toBe(false);
  });

  it("hashes with Argon2id, verifies correct passwords, and rejects wrong ones", async () => {
    const password = "Correct-Horse-Battery-9";
    const encoded = await hashPassword(password, { email: "owner@example.com" });
    expect(encoded.startsWith("$argon2id$")).toBe(true);
    expect(encoded).not.toContain(password);
    expect(await verifyPassword(encoded, password)).toBe(true);
    expect(await verifyPassword(encoded, "Wrong-Password-9")).toBe(false);
    expect(await verifyPassword("not-a-hash", password)).toBe(false);
    expect(await verifyPassword("", password)).toBe(false);

    // Different salts produce different hashes for the same password.
    const second = await hashPassword(password, { enforcePolicy: false });
    expect(second).not.toBe(encoded);
    expect(await verifyPassword(second, password)).toBe(true);

    await expect(hashPassword("weak")).rejects.toThrow(/at least 12/);

    // Constant-time helper never returns true for a null hash.
    expect(await verifyPasswordConstantTime(null, password)).toBe(false);
    expect(await verifyPasswordConstantTime(encoded, password)).toBe(true);
    expect(await verifyPasswordConstantTime(encoded, "Wrong-Password-9")).toBe(false);
  });

  it("generates 32-byte base64url session tokens and stores only their SHA-256 hash", () => {
    const token = generateSessionToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(isWellFormedSessionToken(token)).toBe(true);
    expect(generateSessionToken()).not.toBe(token);

    const hash = hashSessionToken(token);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain(token);
    expect(hashSessionToken(token)).toBe(hash);

    expect(isWellFormedSessionToken(undefined)).toBe(false);
    expect(isWellFormedSessionToken("short")).toBe(false);
    expect(isWellFormedSessionToken(`${token}!`)).toBe(false);
  });

  it("builds explicit session cookie options and clears them on logout", () => {
    const now = new Date("2026-01-01T00:00:00.000Z");
    const expiresAt = new Date(now.getTime() + 12 * 60 * 60 * 1_000);
    const options = buildSessionCookieOptions(expiresAt, { secure: true, now });
    expect(options).toEqual({
      name: SESSION_COOKIE_NAME,
      httpOnly: true,
      sameSite: "lax",
      secure: true,
      path: "/",
      maxAge: 12 * 60 * 60,
    });
    const insecure = buildSessionCookieOptions(expiresAt, { secure: false, now });
    expect(insecure.secure).toBe(false);
    expect(buildSessionCookieOptions(new Date(now.getTime() - 1_000), { now }).maxAge).toBe(0);
    expect(buildClearedSessionCookieOptions({ secure: true })).toEqual({
      name: "aditya_admin_session",
      httpOnly: true,
      sameSite: "lax",
      secure: true,
      path: "/",
      maxAge: 0,
    });
  });

  it("builds namespaced rate-limit keys within length limits", () => {
    expect(buildRateLimitKey("login", "pair", "ipHash", "emailHash")).toBe(
      "login:pair:ipHash:emailHash",
    );
    expect(buildRateLimitKey("x", "", 3)).toBe("x:3");
    expect(() => buildRateLimitKey("")).toThrow();
    expect(() => buildRateLimitKey("a".repeat(201))).toThrow();
  });
});
