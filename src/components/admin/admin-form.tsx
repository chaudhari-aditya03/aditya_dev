"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Archive, CheckCircle2, Loader2, Rocket, Trash2 } from "lucide-react";
import type { AdminActionState } from "@/features/admin/mutation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { humanizeFieldLabel } from "@/components/admin/field-errors";

export interface AdminFormProps {
  action: (prev: AdminActionState, formData: FormData) => Promise<AdminActionState>;
  /** Route to navigate to after a successful save. */
  successPath: string;
  submitLabel?: string;
  children: (fieldErrors: Record<string, string[]> | undefined) => ReactNode;
}

const INITIAL_STATE: AdminActionState = { ok: false };

/** Shared admin form shell: useActionState + router redirect on success. */
export function AdminForm({
  action,
  successPath,
  submitLabel = "Save changes",
  children,
}: AdminFormProps) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, INITIAL_STATE);

  useEffect(() => {
    if (state.ok) {
      router.push(successPath);
      router.refresh();
    }
  }, [router, state.ok, successPath]);

  return (
    <form action={formAction} aria-busy={pending} className="flex flex-col gap-6">
      {state.error ? (
        <div role="alert" className="rounded-sm border border-danger/50 bg-danger/10 px-4 py-3.5">
          <p className="font-mono text-[0.6875rem] leading-none font-medium tracking-[0.1em] text-danger uppercase">
            {state.error}
          </p>
          {state.fieldErrors ? (
            <ul className="mt-2.5 space-y-1.5">
              {Object.entries(state.fieldErrors).map(([field, messages]) => (
                <li key={field} className="text-sm text-text-secondary">
                  <span className="font-medium text-text">{humanizeFieldLabel(field)}:</span>{" "}
                  {messages[0]}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {children(state.fieldErrors)}

      <div className="sticky bottom-0 -mx-4 border-t border-border bg-bg/95 px-4 py-3 backdrop-blur-sm md:-mx-6 md:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" size="md" disabled={pending} aria-busy={pending}>
            {pending ? (
              <Loader2
                aria-hidden="true"
                className="size-4 animate-spin motion-reduce:animate-none"
              />
            ) : (
              <CheckCircle2 aria-hidden="true" className="size-4" />
            )}
            {pending ? "Saving…" : submitLabel}
          </Button>
          {state.ok ? (
            <span
              role="status"
              className="font-mono text-[0.625rem] tracking-[0.08em] text-accent-text uppercase"
            >
              Saved — redirecting…
            </span>
          ) : null}
        </div>
      </div>
    </form>
  );
}

export type StatusActionFn = (id: string, status: string) => Promise<AdminActionState>;

export interface StatusActionsProps {
  id: string;
  status: string;
  /** Server actions from "use server" modules, passed by reference. */
  onPublish?: StatusActionFn;
  onUnpublish?: StatusActionFn;
  onArchive?: StatusActionFn;
  onDelete?: StatusActionFn;
  /** Human label for confirm copy, e.g. project title. */
  itemLabel?: string;
}

function useActionButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run(action: StatusActionFn | undefined, id: string, status = "archived") {
    if (!action || pending) return;
    setPending(true);
    setError(null);
    try {
      const result = await action(id, status);
      if (!result.ok) setError(result.error ?? "Action failed.");
      else router.refresh();
    } catch {
      setError("Action failed. Please retry.");
    } finally {
      setPending(false);
    }
  }
  return { pending, error, run, setError };
}

/** Publish / unpublish / archive / delete controls with confirm + toasts-in-place. */
export function StatusActions({
  id,
  status,
  onPublish,
  onUnpublish,
  onArchive,
  onDelete,
  itemLabel,
}: StatusActionsProps) {
  const { pending, error, run } = useActionButton();
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        {status !== "published" && onPublish ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={pending}
            onClick={() => void run(onPublish, id, "published")}
          >
            <Rocket aria-hidden="true" className="size-3.5" />
            Publish
          </Button>
        ) : null}
        {status === "published" && onUnpublish ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={pending}
            onClick={() => void run(onUnpublish, id, "draft")}
          >
            Unpublish
          </Button>
        ) : null}
        {status !== "archived" && onArchive ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() => void run(onArchive, id, "archived")}
          >
            <Archive aria-hidden="true" className="size-3.5" />
            Archive
          </Button>
        ) : null}
        {onDelete ? (
          <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
            <DialogTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={pending}
                className="text-danger hover:text-danger"
              >
                <Trash2 aria-hidden="true" className="size-3.5" />
                Delete
              </Button>
            </DialogTrigger>
            <DialogContent className="p-6">
              <DialogHeader>
                <DialogTitle>Delete this item?</DialogTitle>
                <DialogDescription>
                  {itemLabel
                    ? `“${itemLabel}” will be permanently deleted.`
                    : "This item will be permanently deleted."}{" "}
                  This cannot be undone. Drafts and published items alike are removed for good.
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
                <Button
                  type="button"
                  variant="danger"
                  size="md"
                  disabled={pending}
                  onClick={async () => {
                    await run(onDelete, id, "archived");
                    setConfirmOpen(false);
                  }}
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                  Yes, delete
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="max-w-64 text-right text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
