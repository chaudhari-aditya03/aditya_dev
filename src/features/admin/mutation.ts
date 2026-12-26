import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { AuditAction, AuditResource } from "@/models/admin-audit-log";
import { recordAuditEvent } from "@/features/auth/audit";
import { requireAdmin } from "@/features/auth/require-admin";
import type { AuthenticatedAdmin } from "@/features/auth/session";
import { AppError } from "@/lib/errors";

export interface AdminActionState<T = unknown> {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  data?: T;
}

export interface AdminMutationOptions {
  resource: AuditResource;
  verb: AuditAction;
  resourceId?: string | null;
  summary: string;
  /** Public/admin paths to revalidate after a successful mutation. */
  revalidatePaths?: readonly string[];
}

function fieldErrorsFrom(error: z.ZodError): Record<string, string[]> {
  const fields: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.map(String).join(".") : "form";
    fields[key] = [...(fields[key] ?? []), issue.message];
  }
  return fields;
}

/**
 * Shared admin-mutation pipeline: `requireAdmin()` → run service mutation →
 * audit log → cache revalidation. Returns an `AdminActionState` suitable for
 * `useActionState` in admin forms. Every admin Server Action goes through here.
 */
export async function runAdminMutation<T>(
  options: AdminMutationOptions,
  run: (admin: AuthenticatedAdmin) => Promise<T>,
): Promise<AdminActionState<T>> {
  let admin: AuthenticatedAdmin;
  try {
    admin = await requireAdmin();
  } catch {
    return { ok: false, error: "Your session has expired. Please sign in again." };
  }

  try {
    const data = await run(admin);
    await recordAuditEvent({
      adminUserId: admin.id,
      actorEmail: admin.email,
      action: options.verb,
      resource: options.resource,
      resourceId: options.resourceId ?? null,
      summary: options.summary,
    });
    for (const path of options.revalidatePaths ?? []) {
      revalidatePath(path);
    }
    return { ok: true, data };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        ok: false,
        error: "Please fix the highlighted fields.",
        fieldErrors: fieldErrorsFrom(error),
      };
    }
    if (error instanceof AppError) {
      return { ok: false, error: error.message };
    }
    return { ok: false, error: "Something went wrong saving that. Please try again." };
  }
}
