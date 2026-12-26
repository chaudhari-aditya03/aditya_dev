import { NextResponse } from "next/server";
import { z } from "zod";
import { GENERIC_LOGIN_ERROR, loginAdmin } from "@/features/auth/service";
import { attachSessionCookie } from "@/features/auth/cookies";
import { assertSameOrigin } from "@/lib/security/origin";
import { getRequestMetadata } from "@/lib/security/request";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
} as const;

const loginBodySchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(200),
});

/** Admin sign-in: same-origin + rate-limited Argon2id check, generic failures. */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
  } catch {
    return NextResponse.json(
      { ok: false, error: GENERIC_LOGIN_ERROR },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: GENERIC_LOGIN_ERROR },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const parsed = loginBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: GENERIC_LOGIN_ERROR },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const metadata = getRequestMetadata(request);
  const result = await loginAdmin({
    email: parsed.data.email,
    password: parsed.data.password,
    ip: metadata.ip,
    userAgent: metadata.userAgent,
  });

  if (!result.ok) {
    const status =
      result.code === "RATE_LIMITED" ? 429 : result.code === "ACCOUNT_LOCKED" ? 423 : 401;
    const headers: Record<string, string> = { ...NO_STORE_HEADERS };
    if (result.retryAfterSeconds) headers["Retry-After"] = String(result.retryAfterSeconds);
    return NextResponse.json(
      {
        ok: false,
        error: result.code === "INVALID_CREDENTIALS" ? GENERIC_LOGIN_ERROR : result.message,
        code: result.code,
      },
      { status, headers },
    );
  }

  const response = NextResponse.json(
    { ok: true, admin: { name: result.admin.name, email: result.admin.email } },
    { headers: NO_STORE_HEADERS },
  );
  return attachSessionCookie(response, result.token, result.expiresAt);
}
