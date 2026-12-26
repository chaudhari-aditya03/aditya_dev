import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Badge, type BadgeVariant } from "@/components/ui/badge";

export interface AdminPageHeaderProps {
  title: string;
  description?: string;
  /** Right-aligned actions (create buttons, preview links…). */
  action?: ReactNode;
}

export function AdminPageHeader({ title, description, action }: AdminPageHeaderProps) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-sans text-3xl leading-tight font-bold tracking-[-0.02em] text-text">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-text-secondary">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
    </div>
  );
}

const STATUS_VARIANTS: Record<string, BadgeVariant> = {
  published: "success",
  draft: "neutral",
  archived: "outline",
  open: "accent",
  "in-progress": "data",
  completed: "neutral",
  new: "accent",
  reviewing: "data",
  accepted: "success",
  declined: "danger",
  spam: "danger",
  read: "neutral",
  replied: "success",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Badge variant={STATUS_VARIANTS[status] ?? "neutral"} className={cn("capitalize", className)}>
      {status}
    </Badge>
  );
}

export function AdminTableShell({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div
      className="overflow-x-auto rounded-md border border-border bg-surface-1"
      role="region"
      aria-label={label}
      tabIndex={0}
    >
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">{children}</table>
    </div>
  );
}

export function AdminTh({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <th
      scope="col"
      className={cn(
        "border-b border-border px-4 py-3 font-mono text-[0.625rem] leading-none font-medium tracking-[0.1em] text-text-muted uppercase",
        className,
      )}
    >
      {children}
    </th>
  );
}

export function AdminTd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <td className={cn("border-b border-border px-4 py-3 align-top text-text-secondary", className)}>
      {children}
    </td>
  );
}

export function AdminEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-md border border-dashed border-border-strong bg-surface-1 px-6 py-14 text-center">
      <h2 className="font-sans text-lg font-semibold text-text">{title}</h2>
      <p className="mx-auto mt-2 max-w-[48ch] text-sm leading-relaxed text-text-secondary">
        {description}
      </p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}
