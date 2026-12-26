import "server-only";
import { connectDB } from "@/lib/db/mongodb";
import { AdminAuditLogModel, type AuditAction, type AuditResource } from "@/models/admin-audit-log";

export interface AuditEventInput {
  adminUserId: string;
  actorEmail: string;
  action: AuditAction;
  resource: AuditResource;
  resourceId?: string | null;
  summary: string;
}

const MAX_SUMMARY_LENGTH = 240;

/** Normalize a human-readable audit summary; callers must never pass secrets. */
export function sanitizeAuditSummary(summary: string): string {
  return summary
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_SUMMARY_LENGTH);
}

/**
 * Append an audit entry. Logging failures are reported to the server console
 * but never block the security-sensitive operation that triggered them.
 */
export async function recordAuditEvent(input: AuditEventInput): Promise<void> {
  const summary = sanitizeAuditSummary(input.summary);
  if (!summary) return;

  try {
    await connectDB();
    await AdminAuditLogModel.create({
      adminUserId: input.adminUserId,
      actorEmail: input.actorEmail.trim().toLowerCase(),
      action: input.action,
      resource: input.resource,
      resourceId: input.resourceId ?? null,
      summary,
    });
  } catch (error) {
    console.error(
      `[audit] failed to record ${input.action} on ${input.resource}:`,
      error instanceof Error ? error.name : "unknown error",
    );
  }
}
