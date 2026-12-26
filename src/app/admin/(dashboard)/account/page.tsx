import { connection } from "next/server";
import { requireAdmin } from "@/features/auth/require-admin";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { ChangePasswordForm, SessionActions } from "@/components/admin/account-actions";
import { Badge } from "@/components/ui/badge";
import { Panel } from "@/components/ui/panel";

export const instant = false;
export const metadata = { title: "Account — Admin", robots: { index: false, follow: false } };

export default async function AdminAccountPage() {
  await connection();
  const admin = await requireAdmin();

  return (
    <div className="mx-auto max-w-3xl">
      <AdminPageHeader
        title="Account & security"
        description="Your identity, password, and active sessions. Changes are audit-logged."
      />

      <div className="flex flex-col gap-6">
        <Panel padding="md">
          <h2 className="font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-text-muted uppercase">
            Signed in as
          </h2>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <p className="text-base font-semibold text-text">{admin.name}</p>
            <Badge variant="accent">{admin.role}</Badge>
          </div>
          <p className="mt-1 text-sm text-text-secondary">{admin.email}</p>
          <p className="mt-3 text-xs leading-relaxed text-text-muted">
            Account deletion and multi-admin management are intentionally out of scope for this
            single-owner workspace. Password recovery runs from the server CLI (
            <code className="font-mono">npm run admin:reset-password</code>).
          </p>
        </Panel>

        <ChangePasswordForm />
        <SessionActions />
      </div>
    </div>
  );
}
