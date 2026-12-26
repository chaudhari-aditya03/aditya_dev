"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, LogOut, ShieldOff } from "lucide-react";
import {
  revokeOtherSessionsAction,
  signOutEverywhereAction,
  changePasswordAction,
} from "@/features/admin/site-actions";
import { AdminForm } from "@/components/admin/admin-form";
import { adminFieldError } from "@/components/admin/field-errors";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Panel } from "@/components/ui/panel";
import { TextField } from "@/components/admin/fields";
import { SectionTitle } from "@/components/admin/fields";

/** Change-password form (verifies current password, revokes other sessions). */
export function ChangePasswordForm() {
  return (
    <Panel padding="md">
      <SectionTitle>Change password</SectionTitle>
      <div className="mt-4">
        <AdminForm
          action={changePasswordAction}
          successPath="/admin/account"
          submitLabel="Change password"
        >
          {(fieldErrors) => (
            <div className="flex flex-col gap-5">
              <TextField
                label="Current password"
                name="currentPassword"
                type="password"
                required
                error={adminFieldError(fieldErrors, "currentPassword")}
              />
              <div className="grid gap-5 md:grid-cols-2">
                <TextField
                  label="New password"
                  name="newPassword"
                  type="password"
                  required
                  hint="12+ characters, at least three of: upper, lower, number, symbol."
                  error={adminFieldError(fieldErrors, "newPassword")}
                />
                <TextField
                  label="Confirm new password"
                  name="confirmPassword"
                  type="password"
                  required
                  error={adminFieldError(fieldErrors, "confirmPassword")}
                />
              </div>
            </div>
          )}
        </AdminForm>
      </div>
    </Panel>
  );
}

/** Session management buttons: revoke others / sign out everywhere. */
export function SessionActions() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  async function revokeOthers() {
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      const result = await revokeOtherSessionsAction();
      if (!result.ok) {
        setError(result.error ?? "Could not revoke sessions.");
        return;
      }
      const revoked = (result.data as { revoked?: number } | undefined)?.revoked;
      setNotice(
        typeof revoked === "number"
          ? `Revoked ${revoked} other session(s). This session stays signed in.`
          : "Other sessions revoked.",
      );
      router.refresh();
    } catch {
      setError("Could not revoke sessions. Please retry.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Panel padding="md">
      <SectionTitle>Sessions</SectionTitle>
      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-sm border border-danger/50 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
        >
          {error}
        </p>
      ) : null}
      {notice ? (
        <p
          role="status"
          className="mt-4 rounded-sm border border-success/50 bg-success/10 px-3.5 py-2.5 text-sm text-success"
        >
          {notice}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          size="md"
          disabled={pending}
          onClick={() => void revokeOthers()}
        >
          <ShieldOff aria-hidden="true" className="size-4" />
          Revoke other sessions
        </Button>

        <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <DialogTrigger asChild>
            <Button type="button" variant="danger" size="md" disabled={pending}>
              <LogOut aria-hidden="true" className="size-4" />
              Sign out everywhere
            </Button>
          </DialogTrigger>
          <DialogContent className="p-6">
            <DialogHeader>
              <DialogTitle>Sign out everywhere?</DialogTitle>
              <DialogDescription>
                Every admin session (including this one) will be revoked immediately and you will
                need to sign in again.
              </DialogDescription>
            </DialogHeader>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => setConfirmOpen(false)}
              >
                Cancel
              </Button>
              <form
                action={async () => {
                  await signOutEverywhereAction();
                }}
              >
                <Button type="submit" variant="danger" size="md">
                  <KeyRound aria-hidden="true" className="size-4" />
                  Yes, sign out everywhere
                </Button>
              </form>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </Panel>
  );
}
