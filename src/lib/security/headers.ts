import { randomBytes } from "node:crypto";

/**
 * Security header builders for admin routes (applied in `src/proxy.ts`).
 * Public pages use the static-friendly CSP below; admin pages use a
 * per-request nonce with `strict-dynamic`.
 */

export const ADMIN_NONCE_HEADER = "x-nonce";

export const BASELINE_SECURITY_HEADERS: Readonly<Record<string, string>> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
};

export function generateCspNonce(): string {
  return randomBytes(16).toString("base64");
}

export interface AdminCspOptions {
  isDev?: boolean;
}

/** Content-Security-Policy for authenticated admin pages. */
export function buildAdminContentSecurityPolicy(
  nonce: string,
  options: AdminCspOptions = {},
): string {
  const isDev = options.isDev ?? false;
  if (!nonce || /['";\s]/.test(nonce)) {
    throw new Error("CSP nonce must be a non-empty token without quotes or whitespace");
  }

  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
    "frame-src 'self' blob:",
    "media-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];

  if (!isDev) directives.push("upgrade-insecure-requests");
  return directives.join("; ");
}

/**
 * Static-friendly CSP for public pages (applied by the proxy in M9).
 * Inline scripts/styles are allowed for Next.js streaming + the theme-init
 * script; object/embed and framing stay locked down, and Turnstile hosts are
 * allow-listed so the widget works when a site key is configured.
 */
export function buildPublicContentSecurityPolicy(): string {
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "connect-src 'self' https://challenges.cloudflare.com",
    "frame-src 'self' blob: https://challenges.cloudflare.com",
    "media-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}
