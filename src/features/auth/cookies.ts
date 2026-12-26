import "server-only";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/config/auth";
import { getServerEnv } from "@/lib/env.server";

export interface SessionCookieOptions {
  name: string;
  httpOnly: true;
  sameSite: "lax";
  secure: boolean;
  path: "/";
  maxAge: number;
}

/** Cookies are `Secure` when running production builds. */
export function isSecureCookieRuntime(): boolean {
  return getServerEnv().NODE_ENV === "production";
}

/**
 * Explicit cookie attributes: HttpOnly, SameSite=Lax, Path=/, explicit
 * Max-Age derived from the session's absolute expiry, Secure in production.
 */
export function buildSessionCookieOptions(
  expiresAt: Date,
  options: { secure?: boolean; now?: Date } = {},
): SessionCookieOptions {
  const now = options.now ?? new Date();
  const maxAge = Math.max(0, Math.floor((expiresAt.getTime() - now.getTime()) / 1_000));
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax",
    secure: options.secure ?? isSecureCookieRuntime(),
    path: "/",
    maxAge,
  };
}

export function buildClearedSessionCookieOptions(
  options: { secure?: boolean } = {},
): SessionCookieOptions {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax",
    secure: options.secure ?? isSecureCookieRuntime(),
    path: "/",
    maxAge: 0,
  };
}

/** Read the raw session token from the request cookie (never logs it). */
export async function readSessionCookie(): Promise<string | null> {
  const store = await cookies();
  return store.get(SESSION_COOKIE_NAME)?.value ?? null;
}

/** Set the admin session cookie from a Server Action or Route Handler. */
export async function setSessionCookie(token: string, expiresAt: Date): Promise<void> {
  const store = await cookies();
  const config = buildSessionCookieOptions(expiresAt);
  store.set({
    name: config.name,
    value: token,
    httpOnly: config.httpOnly,
    sameSite: config.sameSite,
    secure: config.secure,
    path: config.path,
    maxAge: config.maxAge,
  });
}

/** Clear the admin session cookie (logout/expiry). */
export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  const config = buildClearedSessionCookieOptions();
  store.set({
    name: config.name,
    value: "",
    httpOnly: config.httpOnly,
    sameSite: config.sameSite,
    secure: config.secure,
    path: config.path,
    maxAge: config.maxAge,
    expires: new Date(0),
  });
}

/** Attach the session cookie to a Route Handler response. */
export function attachSessionCookie<T extends NextResponse>(
  response: T,
  token: string,
  expiresAt: Date,
): T {
  const config = buildSessionCookieOptions(expiresAt);
  response.cookies.set({
    name: config.name,
    value: token,
    httpOnly: config.httpOnly,
    sameSite: config.sameSite,
    secure: config.secure,
    path: config.path,
    maxAge: config.maxAge,
  });
  return response;
}

/** Clear the session cookie on a Route Handler response. */
export function clearSessionCookieOnResponse<T extends NextResponse>(response: T): T {
  const config = buildClearedSessionCookieOptions();
  response.cookies.set({
    name: config.name,
    value: "",
    httpOnly: config.httpOnly,
    sameSite: config.sameSite,
    secure: config.secure,
    path: config.path,
    maxAge: config.maxAge,
    expires: new Date(0),
  });
  return response;
}
