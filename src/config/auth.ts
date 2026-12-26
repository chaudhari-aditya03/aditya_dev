/**
 * Shared authentication constants.
 * Kept free of server-only/database imports so `src/proxy.ts` can read the
 * cookie name for its optimistic gate.
 */

export const SESSION_COOKIE_NAME = "aditya_admin_session";

/** 32 random bytes (base64url-encoded to 43 characters) per session token. */
export const SESSION_TOKEN_BYTES = 32;

/** Absolute session lifetime: 12 hours. */
export const SESSION_ABSOLUTE_TTL_MS = 12 * 60 * 60 * 1_000;

/** Sessions expire after 4 hours without activity. */
export const SESSION_IDLE_TIMEOUT_MS = 4 * 60 * 60 * 1_000;

/** Throttle `lastUsedAt` writes to at most once every 5 minutes. */
export const SESSION_TOUCH_INTERVAL_MS = 5 * 60 * 1_000;

/** Lock the account for 15 minutes after 5 consecutive failed logins. */
export const LOGIN_MAX_FAILED_ATTEMPTS = 5;
export const LOGIN_LOCKOUT_MS = 15 * 60 * 1_000;

export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;
