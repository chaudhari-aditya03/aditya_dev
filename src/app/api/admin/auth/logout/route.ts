import { NextResponse } from "next/server";
import { logoutAdmin } from "@/features/auth/service";
import { clearSessionCookieOnResponse, readSessionCookie } from "@/features/auth/cookies";
import { assertSameOrigin } from "@/lib/security/origin";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
} as const;

/** Admin sign-out: revoke the current session and clear the cookie. */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
  } catch {
    return NextResponse.json(
      { ok: false, error: "Request origin could not be verified." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const token = await readSessionCookie();
  await logoutAdmin({ token });

  const response = NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
  return clearSessionCookieOnResponse(response);
}
