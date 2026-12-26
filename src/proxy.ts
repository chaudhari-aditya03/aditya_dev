import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME } from "@/config/auth";
import {
  ADMIN_NONCE_HEADER,
  BASELINE_SECURITY_HEADERS,
  buildAdminContentSecurityPolicy,
  buildPublicContentSecurityPolicy,
  generateCspNonce,
} from "@/lib/security/headers";

/**
 * Optimistic admin gate (no database access) plus security headers.
 *
 * Admin areas get the cookie gate + per-request nonce CSP + no-store; every
 * other matched route gets baseline headers + the public CSP. This only
 * checks whether a session cookie is present — it is never the authorization
 * boundary: layouts, Server Actions, and Route Handlers call `requireAdmin()`
 * from `src/features/auth/require-admin.ts`. The playground frame route
 * (`/lab/frame`) is excluded by the matcher and serves its own CSP.
 */

const LOGIN_PAGE_PATH = "/admin/login";
const LOGIN_API_PATH = "/api/admin/auth/login";

const PUBLIC_CSP = buildPublicContentSecurityPolicy();

export function proxy(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;
  const isAdminArea =
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/api/admin" ||
    pathname.startsWith("/api/admin/");

  if (!isAdminArea) {
    const response = NextResponse.next();
    for (const [name, value] of Object.entries(BASELINE_SECURITY_HEADERS)) {
      response.headers.set(name, value);
    }
    response.headers.set("Content-Security-Policy", PUBLIC_CSP);
    return response;
  }

  const isAdminApi = pathname === "/api/admin" || pathname.startsWith("/api/admin/");
  const isLoginRoute = pathname === LOGIN_PAGE_PATH || pathname === LOGIN_API_PATH;
  const hasSessionCookie = Boolean(request.cookies.get(SESSION_COOKIE_NAME)?.value);

  if (!isLoginRoute && !hasSessionCookie) {
    if (isAdminApi) {
      const response = NextResponse.json(
        { ok: false, error: "Authentication required." },
        { status: 401 },
      );
      response.headers.set("Cache-Control", "no-store");
      response.headers.set("X-Content-Type-Options", "nosniff");
      return response;
    }

    const loginUrl = new URL(LOGIN_PAGE_PATH, request.url);
    const nextPath = `${pathname}${search}`;
    if (nextPath && nextPath !== "/admin" && !nextPath.startsWith("//")) {
      loginUrl.searchParams.set("next", nextPath);
    }
    const response = NextResponse.redirect(loginUrl);
    response.headers.set("Cache-Control", "no-store");
    return response;
  }

  // Authenticated (or login) admin request: attach nonce/CSP plan hooks and
  // baseline security headers. Actual session validation happens server-side.
  const nonce = generateCspNonce();
  const isDev = process.env.NODE_ENV !== "production";
  const csp = buildAdminContentSecurityPolicy(nonce, { isDev });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(ADMIN_NONCE_HEADER, nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  for (const [name, value] of Object.entries(BASELINE_SECURITY_HEADERS)) {
    response.headers.set(name, value);
  }
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/admin",
    "/api/admin/:path*",
    "/api/admin",
    // Everything else except static assets, the playground frame (own CSP),
    // media files, and dotted paths (sitemap/robots/icon files).
    "/((?!_next/static|_next/image|favicon.ico|lab/frame|api/media/|.*\\..*).*)",
  ],
};
