import "server-only";
import { createHash } from "node:crypto";
import { getServerEnv } from "@/lib/env.server";
import { getClientIp } from "@/lib/rate-limit/client-ip";

export const MAX_USER_AGENT_LENGTH = 300;

/** Hash an arbitrary sensitive identifier with a server secret (SHA-256 hex). */
export function hashWithSecret(value: string, secret: string): string {
  if (!secret) throw new Error("A hashing secret is required");
  return createHash("sha256").update(`${value}${secret}`).digest("hex");
}

/** Salted hash for rate-limit keys and metadata — raw IPs are never stored. */
export function hashIpAddress(ip: string, secret: string): string {
  return hashWithSecret(ip.trim().toLowerCase(), secret);
}

/** Normalized email hash for per-email rate limiting and lookup. */
export function hashEmailAddress(email: string, secret: string): string {
  return hashWithSecret(email.trim().toLowerCase(), secret);
}

/** Trim and cap the User-Agent string; strip control characters. */
export function normalizeUserAgent(value: string | null | undefined): string | null {
  if (!value) return null;
  const cleaned = value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_USER_AGENT_LENGTH);
  return cleaned.length > 0 ? cleaned : null;
}

export interface RequestMetadata {
  ip: string;
  ipHash: string;
  userAgent: string | null;
}

/**
 * Resolve non-sensitive request metadata for persistence/logging.
 * Only the salted IP hash is stored with submissions and sessions.
 */
export function getRequestMetadata(
  request: Request,
  options: { secret?: string; ip?: string } = {},
): RequestMetadata {
  const ip = options.ip ?? getClientIp(request);
  const secret = options.secret ?? getServerEnv().IP_HASH_SECRET;
  return {
    ip,
    ipHash: hashIpAddress(ip, secret),
    userAgent: normalizeUserAgent(request.headers.get("user-agent")),
  };
}
