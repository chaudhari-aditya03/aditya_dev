/**
 * Fixed-window rate limits from docs/DATABASE_SCHEMA.md §9.2.
 * Initial values; adjust deliberately and update tests/documentation together.
 */
export const RATE_LIMITS = {
  contactIp: { limit: 3, windowMs: 10 * 60_000 },
  contactEmail: { limit: 5, windowMs: 24 * 60 * 60_000 },
  collaborationIp: { limit: 3, windowMs: 60 * 60_000 },
  collaborationEmail: { limit: 5, windowMs: 24 * 60 * 60_000 },
  searchIp: { limit: 60, windowMs: 60_000 },
  loginPair: { limit: 5, windowMs: 15 * 60_000 },
  loginIp: { limit: 20, windowMs: 15 * 60_000 },
  mediaUploadAdmin: { limit: 30, windowMs: 60 * 60_000 },
} as const;

export type RateLimitScope = keyof typeof RATE_LIMITS;

export const PUBLIC_PAGE_SIZE = {
  default: 12,
  max: 48,
} as const;
