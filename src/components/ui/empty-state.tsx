import type { LucideIcon } from "lucide-react";
import { Inbox } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

/** Designed empty state for lists, search results, and missing content. */
export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-sm border border-dashed border-border-strong bg-surface-1/40 px-6 py-12 text-center",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="flex size-11 items-center justify-center rounded-full border border-border bg-surface-2 text-text-muted"
      >
        <Icon className="size-5" strokeWidth={1.6} />
      </span>
      <h3 className="font-sans text-lg font-semibold tracking-[-0.01em] text-text">{title}</h3>
      <p className="max-w-[44ch] text-sm leading-relaxed text-text-secondary">{description}</p>
      {action ? <div className="mt-2 flex flex-wrap justify-center gap-3">{action}</div> : null}
    </div>
  );
}
