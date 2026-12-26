import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { SESSION_TOKEN_BYTES } from "@/config/auth";

/** Generate a cryptographically random raw session token (base64url). */
export function generateSessionToken(): string {
  return randomBytes(SESSION_TOKEN_BYTES).toString("base64url");
}

/** SHA-256 hex digest stored in `AdminSession.tokenHash`; the raw token is never stored. */
export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

/** Structural check for a base64url 32-byte token before hashing/lookup. */
export function isWellFormedSessionToken(token: unknown): token is string {
  return typeof token === "string" && /^[A-Za-z0-9_-]{43}$/.test(token);
}
