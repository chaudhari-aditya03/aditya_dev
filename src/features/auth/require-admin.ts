import "server-only";
import { AppError } from "@/lib/errors";
import { readSessionCookie } from "./cookies";
import { validateSessionToken, type AuthenticatedAdmin, type SessionContext } from "./session";

/**
 * Server-side authorization boundary.
 * Every admin layout, Server Action, and admin Route Handler calls one of
 * these helpers directly; the proxy's cookie check is only optimistic.
 */

export async function getCurrentSession(): Promise<SessionContext | null> {
  try {
    const token = await readSessionCookie();
    if (!token) return null;
    return await validateSessionToken(token);
  } catch (error) {
    // Outside a request scope (e.g., misconfigured caller) or cookie failure:
    // treat as unauthenticated rather than leaking internals.
    if (error instanceof AppError) throw error;
    return null;
  }
}

export async function getCurrentAdmin(): Promise<AuthenticatedAdmin | null> {
  const session = await getCurrentSession();
  return session?.admin ?? null;
}

export async function requireAdminSession(): Promise<SessionContext> {
  const session = await getCurrentSession();
  if (!session) {
    throw new AppError("Authentication required.", {
      code: "UNAUTHORIZED",
      status: 401,
    });
  }
  return session;
}

export async function requireAdmin(): Promise<AuthenticatedAdmin> {
  const session = await requireAdminSession();
  return session.admin;
}
