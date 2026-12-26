import "server-only";
import { getServerEnv } from "@/lib/env.server";
import { AppError } from "@/lib/errors";

export const SAME_ORIGIN_ERROR_CODE = "FORBIDDEN_ORIGIN";

/** Extract the normalized `scheme://host[:port]` origin from a URL or origin value. */
export function normalizeOrigin(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed === "null" || /\s/.test(trimmed)) return null;

  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    return url.origin.toLowerCase();
  } catch {
    return null;
  }
}

export interface SameOriginOptions {
  /** Extra trusted origins (e.g., custom domains behind a proxy). */
  allowedOrigins?: readonly string[];
  /** Configured canonical site URL; defaults to server env. */
  siteUrl?: string;
}

/**
 * Strict same-origin check for mutating admin requests.
 * Requires an `Origin` header that is exactly an origin (no path) and matches
 * the request origin or the configured canonical site URL. Missing, `null`, or
 * mismatched origins are rejected.
 */
export function isSameOriginRequest(request: Request, options: SameOriginOptions = {}): boolean {
  const header = request.headers.get("origin")?.trim();
  const origin = normalizeOrigin(header);
  if (!header || !origin) return false;
  // `Origin` must be a bare origin — reject values carrying a path/query/slash.
  if (header.toLowerCase() !== origin) return false;

  const allowed = new Set<string>();

  try {
    const requestOrigin = normalizeOrigin(request.url);
    if (requestOrigin) allowed.add(requestOrigin);
  } catch {
    // Ignore malformed request URLs; explicit allowlist below still applies.
  }

  const siteUrl = options.siteUrl ?? getServerEnv().NEXT_PUBLIC_SITE_URL;
  const siteOrigin = normalizeOrigin(siteUrl);
  if (siteOrigin) allowed.add(siteOrigin);

  for (const candidate of options.allowedOrigins ?? []) {
    const normalized = normalizeOrigin(candidate);
    if (normalized) allowed.add(normalized);
  }

  return allowed.has(origin);
}

/** Throw a 403 AppError unless the request has a verified same-origin `Origin`. */
export function assertSameOrigin(request: Request, options: SameOriginOptions = {}): void {
  if (!isSameOriginRequest(request, options)) {
    throw new AppError("Request origin could not be verified.", {
      code: SAME_ORIGIN_ERROR_CODE,
      status: 403,
    });
  }
}
