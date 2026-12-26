import "server-only";
import { isIP } from "node:net";
import { getServerEnv } from "@/lib/env.server";

/** Fallback when no trustworthy IP header exists (local dev/tests). */
export const FALLBACK_CLIENT_IP = "local";

/**
 * Normalize a single IP header value. Accepts plain IPv4/IPv6, bracketed IPv6
 * with an optional port, and IPv4 with a port. Rejects arbitrary strings.
 */
export function normalizeIpCandidate(raw: string | null | undefined): string | null {
  if (!raw) return null;

  let value = raw.trim().replace(/^"|"$/g, "");
  if (!value || value.length > 64) return null;

  if (value.startsWith("[")) {
    const closing = value.indexOf("]");
    if (closing === -1) return null;
    value = value.slice(1, closing);
  } else if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(value)) {
    value = value.slice(0, value.lastIndexOf(":"));
  }

  const zoneIndex = value.indexOf("%");
  if (zoneIndex !== -1) value = value.slice(0, zoneIndex);

  if (isIP(value) === 0) return null;
  return value.toLowerCase();
}

/**
 * Resolve the client IP from request headers.
 * `x-forwarded-for` is honored only when explicitly configured to trust a
 * proxy platform (Vercel, reverse proxy); otherwise only `x-real-ip` is read.
 */
export function extractClientIp(headers: Headers, options: { trustProxy: boolean }): string {
  if (options.trustProxy) {
    const forwarded = headers.get("x-forwarded-for");
    if (forwarded) {
      for (const part of forwarded.split(",")) {
        const candidate = normalizeIpCandidate(part);
        if (candidate) return candidate;
      }
    }
  }

  const realIp = normalizeIpCandidate(headers.get("x-real-ip"));
  if (realIp) return realIp;

  return FALLBACK_CLIENT_IP;
}

/** Request-scoped client IP using validated server env proxy policy. */
export function getClientIp(request: Request): string {
  return extractClientIp(request.headers, {
    trustProxy: getServerEnv().TRUST_PROXY_HEADERS,
  });
}
