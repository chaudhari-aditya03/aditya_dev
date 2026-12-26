import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import type { ComponentPropsWithRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type NoticeTone = "info" | "warning" | "success" | "danger";

const toneStyles: Record<NoticeTone, { container: string; icon: string }> = {
  info: {
    container: "border-l-info bg-info/8",
    icon: "text-info",
  },
  warning: {
    container: "border-l-warning bg-warning/8",
    icon: "text-warning",
  },
  success: {
    container: "border-l-success bg-success/8",
    icon: "text-success",
  },
  danger: {
    container: "border-l-danger bg-danger/8",
    icon: "text-danger",
  },
};

const toneIcons: Record<NoticeTone, ReactNode> = {
  info: <Info className="size-4" strokeWidth={1.75} />,
  warning: <TriangleAlert className="size-4" strokeWidth={1.75} />,
  success: <CircleCheck className="size-4" strokeWidth={1.75} />,
  danger: <CircleAlert className="size-4" strokeWidth={1.75} />,
};

export interface NoticeProps extends ComponentPropsWithRef<"div"> {
  tone?: NoticeTone;
  title?: string;
  action?: ReactNode;
}

/**
 * Inline callout with a tonal left rule. Use `role="alert"` at call sites for
 * urgent errors; static notices intentionally announce nothing.
 */
export function Notice({
  tone = "info",
  title,
  action,
  className,
  children,
  ...props
}: NoticeProps) {
  const styles = toneStyles[tone];

  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-sm border border-l-2 border-border bg-surface-1/70 px-4 py-3.5",
        styles.container,
        className,
      )}
      {...props}
    >
      <span aria-hidden="true" className={cn("mt-0.5 shrink-0", styles.icon)}>
        {toneIcons[tone]}
      </span>
      <div className="min-w-0 flex-1 text-sm leading-relaxed text-text-secondary">
        {title ? <p className="font-semibold text-text">{title}</p> : null}
        <div className={title ? "mt-0.5" : undefined}>{children}</div>
      </div>
      {action ? <div className="shrink-0 self-center">{action}</div> : null}
    </div>
  );
}
