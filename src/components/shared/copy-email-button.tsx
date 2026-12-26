"use client";

import { Mail } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export interface CopyEmailButtonProps {
  email: string;
  className?: string;
}

/**
 * Icon-only copy-email action rendered only when a public email exists.
 * Announces the result through a toast (Sonner's live region).
 */
export function CopyEmailButton({ email, className }: CopyEmailButtonProps) {
  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(email);
      toast.success("Email address copied", { description: email });
    } catch {
      toast.error("Couldn't copy automatically", { description: email });
    }
  }

  return (
    <button
      type="button"
      onClick={copyEmail}
      aria-label={`Copy email address ${email}`}
      title="Copy email address"
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface-1 text-text-secondary",
        "transition-colors duration-[var(--dur-fast)] ease-[var(--ease-snap-cubic)] hover:border-accent-line hover:text-text active:bg-surface-2",
        className,
      )}
    >
      <Mail aria-hidden="true" className="size-[1.15rem]" strokeWidth={1.6} />
    </button>
  );
}
