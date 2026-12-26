/**
 * Server-only environment access.
 *
 * Validation is lazy: importing this module never reads or validates env values.
 * The first call to `getServerEnv()` parses and freezes them, which keeps
 * `next build` and purely presentational pages independent of database credentials.
 */
import "server-only";
import { z } from "zod";

export const DEV_IP_HASH_SECRET = "dev-only-insecure-ip-hash-secret-change-me";

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalString = z.preprocess(emptyToUndefined, z.string().trim().min(1).optional());

const optionalEmail = z.preprocess(emptyToUndefined, z.string().trim().pipe(z.email()).optional());

const booleanFlag = z
  .preprocess(emptyToUndefined, z.enum(["true", "false"]).optional())
  .transform((value) => value === "true");

const serverEnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    MONGODB_URI: z.preprocess(
      emptyToUndefined,
      z
        .string({ error: "Missing or empty connection string" })
        .trim()
        .min(1, "Missing or empty connection string")
        .refine(
          (value) => value.startsWith("mongodb://") || value.startsWith("mongodb+srv://"),
          "MONGODB_URI must start with mongodb:// or mongodb+srv://",
        ),
    ),
    MONGODB_DB_NAME: z.string().trim().min(1).default("adityadev"),
    IP_HASH_SECRET: optionalString,
    NEXT_PUBLIC_SITE_URL: z.url({ protocol: /^https?$/ }).default("http://localhost:3000"),
    ALLOW_INDEXING: booleanFlag,
    RESEND_API_KEY: optionalString,
    NOTIFY_FROM_EMAIL: optionalEmail,
    ADMIN_NOTIFICATION_EMAIL: optionalEmail,
    TURNSTILE_SECRET_KEY: optionalString,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: optionalString,
    TRUST_PROXY_HEADERS: booleanFlag,
    RATE_LIMIT_BYPASS: booleanFlag,
  })
  .superRefine((value, ctx) => {
    if (value.NODE_ENV !== "production") return;

    if (
      !value.IP_HASH_SECRET ||
      value.IP_HASH_SECRET.length < 32 ||
      value.IP_HASH_SECRET === DEV_IP_HASH_SECRET ||
      value.IP_HASH_SECRET.startsWith("dev-only-")
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["IP_HASH_SECRET"],
        message:
          "IP_HASH_SECRET must be a unique random value of at least 32 characters in production (not a development placeholder)",
      });
    }

    if (value.RATE_LIMIT_BYPASS) {
      ctx.addIssue({
        code: "custom",
        path: ["RATE_LIMIT_BYPASS"],
        message: "RATE_LIMIT_BYPASS is only honored outside production and must be false",
      });
    }
  });

type ParsedServerEnv = z.output<typeof serverEnvSchema>;
export type ServerEnv = Omit<ParsedServerEnv, "IP_HASH_SECRET"> & { IP_HASH_SECRET: string };

export function parseServerEnv(raw: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse(raw);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    // Never include raw values in the message — only field names and guidance.
    throw new Error(`Invalid server environment configuration — ${details}`);
  }

  const parsed = result.data;
  const ipHashSecret =
    parsed.IP_HASH_SECRET ?? (parsed.NODE_ENV === "production" ? undefined : DEV_IP_HASH_SECRET);

  if (!ipHashSecret) {
    throw new Error("Invalid server environment configuration — IP_HASH_SECRET: required");
  }

  return Object.freeze({ ...parsed, IP_HASH_SECRET: ipHashSecret });
}

let cachedServerEnv: ServerEnv | null = null;

/** Validate and return server environment values. Throws a field-level message on misconfiguration. */
export function getServerEnv(): ServerEnv {
  if (cachedServerEnv) return cachedServerEnv;

  cachedServerEnv = parseServerEnv({
    NODE_ENV: process.env.NODE_ENV,
    MONGODB_URI: process.env.MONGODB_URI,
    MONGODB_DB_NAME: process.env.MONGODB_DB_NAME,
    IP_HASH_SECRET: process.env.IP_HASH_SECRET,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    ALLOW_INDEXING: process.env.ALLOW_INDEXING,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    NOTIFY_FROM_EMAIL: process.env.NOTIFY_FROM_EMAIL,
    ADMIN_NOTIFICATION_EMAIL: process.env.ADMIN_NOTIFICATION_EMAIL,
    TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
    TRUST_PROXY_HEADERS: process.env.TRUST_PROXY_HEADERS,
    RATE_LIMIT_BYPASS: process.env.RATE_LIMIT_BYPASS,
  });

  return cachedServerEnv;
}
