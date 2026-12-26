import "server-only";
import { getServerEnv } from "@/lib/env.server";

export const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
export const TURNSTILE_TIMEOUT_MS = 5_000;

export interface TurnstileVerification {
  success: boolean;
  /** True when no Turnstile secret is configured and verification is disabled. */
  skipped: boolean;
  errorCodes: string[];
}

export interface VerifyTurnstileOptions {
  secretKey?: string;
  remoteIp?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

/** True when server-side Turnstile verification is configured. */
export function isTurnstileEnabled(): boolean {
  return Boolean(getServerEnv().TURNSTILE_SECRET_KEY);
}

/**
 * Verify a Turnstile token when the integration is enabled.
 * Fails closed on network/parse errors; returns `{ skipped: true }` when no
 * secret is configured so forms can work without Turnstile in development.
 */
export async function verifyTurnstileToken(
  token: string | null | undefined,
  options: VerifyTurnstileOptions = {},
): Promise<TurnstileVerification> {
  const secret = options.secretKey ?? getServerEnv().TURNSTILE_SECRET_KEY;

  if (!secret) {
    return { success: true, skipped: true, errorCodes: [] };
  }

  const responseToken = typeof token === "string" ? token.trim() : "";
  if (!responseToken) {
    return { success: false, skipped: false, errorCodes: ["missing-input-response"] };
  }

  const body = new URLSearchParams({ secret, response: responseToken });
  if (options.remoteIp) body.set("remoteip", options.remoteIp);

  try {
    const doFetch = options.fetchImpl ?? fetch;
    const response = await doFetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(options.timeoutMs ?? TURNSTILE_TIMEOUT_MS),
    });

    if (!response.ok) {
      return { success: false, skipped: false, errorCodes: ["verification-failed"] };
    }

    const payload: unknown = await response.json();
    const result =
      typeof payload === "object" && payload !== null
        ? (payload as { success?: unknown; "error-codes"?: unknown })
        : {};

    const errorCodes = Array.isArray(result["error-codes"])
      ? result["error-codes"].filter((code): code is string => typeof code === "string")
      : [];

    return { success: result.success === true, skipped: false, errorCodes };
  } catch {
    return { success: false, skipped: false, errorCodes: ["verification-failed"] };
  }
}
