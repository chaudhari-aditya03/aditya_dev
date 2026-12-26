import { describe, expect, it } from "vitest";
import { parsePublicEnv } from "@/lib/env";
import { DEV_IP_HASH_SECRET, parseServerEnv } from "@/lib/env.server";

const VALID_URI = "mongodb://127.0.0.1:27017/adityadev";
const STRONG_SECRET = "Q9v2mN7xR4tK8pL3wZ6cB1hF5jD0sA2eG7uY4iO9";

describe("parsePublicEnv", () => {
  it("applies defaults when optional public variables are absent", () => {
    expect(parsePublicEnv({})).toEqual({
      NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: undefined,
    });
  });

  it("treats an empty Turnstile site key as unset", () => {
    const env = parsePublicEnv({ NEXT_PUBLIC_TURNSTILE_SITE_KEY: "   " });
    expect(env.NEXT_PUBLIC_TURNSTILE_SITE_KEY).toBeUndefined();
  });

  it("accepts https origins and Turnstile keys", () => {
    const env = parsePublicEnv({
      NEXT_PUBLIC_SITE_URL: "https://adityadev.example",
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: "0x4AAAAAAAtestkey",
    });
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("https://adityadev.example");
    expect(env.NEXT_PUBLIC_TURNSTILE_SITE_KEY).toBe("0x4AAAAAAAtestkey");
  });

  it("rejects non-http(s) URLs and names the failing variable", () => {
    expect(() => parsePublicEnv({ NEXT_PUBLIC_SITE_URL: "ftp://example.com" })).toThrow(
      /NEXT_PUBLIC_SITE_URL/,
    );
  });
});

describe("parseServerEnv", () => {
  it("applies development defaults without requiring production secrets", () => {
    const env = parseServerEnv({ MONGODB_URI: VALID_URI });

    expect(env.NODE_ENV).toBe("development");
    expect(env.MONGODB_DB_NAME).toBe("adityadev");
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("http://localhost:3000");
    expect(env.ALLOW_INDEXING).toBe(false);
    expect(env.TRUST_PROXY_HEADERS).toBe(false);
    expect(env.RATE_LIMIT_BYPASS).toBe(false);
    expect(env.IP_HASH_SECRET).toBe(DEV_IP_HASH_SECRET);
    expect(env.RESEND_API_KEY).toBeUndefined();
    expect(env.NOTIFY_FROM_EMAIL).toBeUndefined();
    expect(env.ADMIN_NOTIFICATION_EMAIL).toBeUndefined();
    expect(env.TURNSTILE_SECRET_KEY).toBeUndefined();
  });

  it("treats blank optional integrations as disabled", () => {
    const env = parseServerEnv({
      MONGODB_URI: VALID_URI,
      RESEND_API_KEY: "",
      NOTIFY_FROM_EMAIL: "  ",
      TURNSTILE_SECRET_KEY: "",
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: "",
    });

    expect(env.RESEND_API_KEY).toBeUndefined();
    expect(env.NOTIFY_FROM_EMAIL).toBeUndefined();
    expect(env.TURNSTILE_SECRET_KEY).toBeUndefined();
    expect(env.NEXT_PUBLIC_TURNSTILE_SITE_KEY).toBeUndefined();
  });

  it("parses boolean flags strictly and trims email addresses", () => {
    const env = parseServerEnv({
      MONGODB_URI: VALID_URI,
      ALLOW_INDEXING: "true",
      TRUST_PROXY_HEADERS: "true",
      NOTIFY_FROM_EMAIL: "  owner@example.com ",
      ADMIN_NOTIFICATION_EMAIL: "alerts@example.com",
    });

    expect(env.ALLOW_INDEXING).toBe(true);
    expect(env.TRUST_PROXY_HEADERS).toBe(true);
    expect(env.NOTIFY_FROM_EMAIL).toBe("owner@example.com");
    expect(env.ADMIN_NOTIFICATION_EMAIL).toBe("alerts@example.com");
  });

  it("requires a valid mongodb connection string", () => {
    expect(() => parseServerEnv({})).toThrow(/MONGODB_URI/);
    expect(() => parseServerEnv({ MONGODB_URI: "postgres://localhost/db" })).toThrow(/MONGODB_URI/);
  });

  it("accepts a fully configured production environment", () => {
    const env = parseServerEnv({
      NODE_ENV: "production",
      MONGODB_URI: "mongodb+srv://app:secret@cluster.example.mongodb.net/adityadev",
      MONGODB_DB_NAME: "adityadev",
      IP_HASH_SECRET: STRONG_SECRET,
      NEXT_PUBLIC_SITE_URL: "https://adityadev.example",
      ALLOW_INDEXING: "true",
      RESEND_API_KEY: "re_test_key",
      NOTIFY_FROM_EMAIL: "notifications@adityadev.example",
      ADMIN_NOTIFICATION_EMAIL: "owner@adityadev.example",
      TURNSTILE_SECRET_KEY: "turnstile-secret",
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: "turnstile-site-key",
      TRUST_PROXY_HEADERS: "true",
      RATE_LIMIT_BYPASS: "false",
    });

    expect(env.NODE_ENV).toBe("production");
    expect(env.IP_HASH_SECRET).toBe(STRONG_SECRET);
    expect(env.ALLOW_INDEXING).toBe(true);
    expect(Object.isFrozen(env)).toBe(true);
  });

  it("rejects a missing, short, or placeholder IP hash secret in production", () => {
    const base = { NODE_ENV: "production", MONGODB_URI: VALID_URI };

    expect(() => parseServerEnv(base)).toThrow(/IP_HASH_SECRET/);
    expect(() => parseServerEnv({ ...base, IP_HASH_SECRET: "too-short" })).toThrow(
      /IP_HASH_SECRET/,
    );
    expect(() => parseServerEnv({ ...base, IP_HASH_SECRET: DEV_IP_HASH_SECRET })).toThrow(
      /IP_HASH_SECRET/,
    );
  });

  it("rejects RATE_LIMIT_BYPASS in production", () => {
    expect(() =>
      parseServerEnv({
        NODE_ENV: "production",
        MONGODB_URI: VALID_URI,
        IP_HASH_SECRET: STRONG_SECRET,
        RATE_LIMIT_BYPASS: "true",
      }),
    ).toThrow(/RATE_LIMIT_BYPASS/);
  });

  it("reports every invalid field without leaking secret values", () => {
    let message = "";

    try {
      parseServerEnv({
        MONGODB_URI: "mysql://user:credential-s3cr3t@host/adityadev",
        ALLOW_INDEXING: "yes",
        NOTIFY_FROM_EMAIL: "not-an-email",
      });
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }

    expect(message).toMatch(/MONGODB_URI/);
    expect(message).toMatch(/ALLOW_INDEXING/);
    expect(message).toMatch(/NOTIFY_FROM_EMAIL/);
    expect(message).not.toContain("credential-s3cr3t");
    expect(message).not.toContain("not-an-email");
  });
});
