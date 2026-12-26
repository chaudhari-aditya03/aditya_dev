/**
 * Public (browser-safe) environment access.
 *
 * Only variables prefixed with `NEXT_PUBLIC_` may live here. Server-only secrets
 * belong in `env.server.ts`, which imports `server-only`.
 */
import { z } from "zod";

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

export const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url({ protocol: /^https?$/ }).default("http://localhost:3000"),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(1).optional(),
  ),
});

export type PublicEnv = z.output<typeof publicEnvSchema>;

/** Parse raw public env values. Exported separately so tests can exercise it. */
export function parsePublicEnv(raw: Record<string, string | undefined>): PublicEnv {
  const result = publicEnvSchema.safeParse(raw);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid public environment configuration — ${details}`);
  }

  return result.data;
}

// Access `process.env.NEXT_PUBLIC_*` literally so Next.js can inline values in client bundles.
export const publicEnv = parsePublicEnv({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
});
