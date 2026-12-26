import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import type { RateLimitScope } from "@/config/limits";
import { getServerEnv } from "@/lib/env.server";
import { AppError } from "@/lib/errors";
import { assertRateLimit, buildRateLimitKey, RateLimitExceededError } from "@/lib/rate-limit";
import { assertSameOrigin } from "@/lib/security/origin";
import { getRequestMetadata, hashEmailAddress } from "@/lib/security/request";
import { HONEYPOT_FIELD, evaluateSpamSignals } from "@/lib/security/spam";
import { verifyTurnstileToken } from "@/lib/security/turnstile";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
} as const;

export interface CreatedSubmission {
  id: string;
  reference: string;
  createdAt: string;
}

export interface PublicSubmissionConfig<TInput> {
  /** Parse/validate the picked public fields (throws ZodError → 400). */
  parse: (body: Record<string, unknown>) => TInput;
  /** Email used for the per-email rate-limit bucket. */
  emailOf: (input: TInput) => string;
  /** Free-text fields scanned for excess links. */
  textOf: (body: Record<string, unknown>) => string;
  /** Persist the submission (service re-validates strictly). */
  create: (
    input: TInput,
    meta: { ipHash: string; userAgent: string | null },
  ) => Promise<CreatedSubmission>;
  /** Best-effort owner notification (never throws into the response). */
  notify: (created: CreatedSubmission, input: TInput) => Promise<void>;
  ipScope: RateLimitScope;
  emailScope: RateLimitScope;
  ipKeyPrefix: string;
  emailKeyPrefix: string;
}

function jsonError(
  status: number,
  error: string,
  extra: Record<string, unknown> = {},
  headers: Record<string, string> = {},
) {
  return NextResponse.json(
    { ok: false, error, ...extra },
    { status, headers: { ...NO_STORE_HEADERS, ...headers } },
  );
}

function fieldErrorsFrom(error: z.ZodError): Record<string, string[]> {
  const fields: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.map(String).join(".") : "form";
    fields[key] = [...(fields[key] ?? []), issue.message];
  }
  return fields;
}

/**
 * Shared pipeline for public submissions (contact + collaboration):
 * same-origin → JSON → honeypot/time-trap/link spam (generic success, no
 * record) → Turnstile (when configured) → Zod validation → atomic IP/email
 * rate limits → persist → best-effort notification. Raw client IP is never
 * stored — only its salted hash.
 */
export async function handlePublicSubmission<TInput>(
  request: Request,
  config: PublicSubmissionConfig<TInput>,
): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
  } catch {
    return jsonError(403, "Request origin could not be verified.");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Please send the form as JSON.");
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return jsonError(400, "Please send the form as JSON.");
  }
  const record = body as Record<string, unknown>;

  // Spam signals first: bots get a generic success and nothing is stored.
  const spam = evaluateSpamSignals({
    honeypot: record[HONEYPOT_FIELD],
    startedAt: record.formStartedAt,
    text: config.textOf(record),
  });
  if (!spam.ok) {
    return NextResponse.json(
      { ok: true, data: { reference: null, createdAt: null, accepted: true } },
      { status: 202, headers: NO_STORE_HEADERS },
    );
  }

  const { ip, ipHash, userAgent } = getRequestMetadata(request);
  const turnstile = await verifyTurnstileToken(
    typeof record.turnstileToken === "string" ? record.turnstileToken : null,
    { remoteIp: ip === "local" ? undefined : ip },
  );
  if (!turnstile.success) {
    return jsonError(400, "Verification failed. Please reload the page and try again.");
  }

  let input: TInput;
  try {
    input = config.parse(record);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return jsonError(400, "Please fix the highlighted fields and try again.", {
        fieldErrors: fieldErrorsFrom(error),
      });
    }
    throw error;
  }

  try {
    await assertRateLimit(config.ipScope, buildRateLimitKey(config.ipKeyPrefix, "ip", ipHash));
    await assertRateLimit(
      config.emailScope,
      buildRateLimitKey(
        config.emailKeyPrefix,
        "email",
        hashEmailAddress(config.emailOf(input), getServerEnv().IP_HASH_SECRET),
      ),
    );
  } catch (error) {
    if (error instanceof RateLimitExceededError) {
      return jsonError(
        429,
        "Too many submissions — please wait a while and try again. Your message has not been sent.",
        {},
        { "Retry-After": String(error.retryAfterSeconds) },
      );
    }
    throw error;
  }

  try {
    const created = await config.create(input, { ipHash, userAgent });
    try {
      await config.notify(created, input);
    } catch {
      // Notification is best-effort; the stored submission already succeeded.
    }
    return NextResponse.json(
      {
        ok: true,
        data: { reference: created.reference, createdAt: created.createdAt, accepted: true },
      },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return jsonError(400, "Please fix the highlighted fields and try again.", {
        fieldErrors: fieldErrorsFrom(error),
      });
    }
    if (error instanceof AppError) {
      return jsonError(error.status, error.message);
    }
    return jsonError(500, "Something went wrong sending that. Please try again in a moment.");
  }
}
