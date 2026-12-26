import type { ComponentPropsWithRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface DataRowProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  label: ReactNode;
  value: ReactNode;
  mono?: boolean;
}

/**
 * Label/value row with a hairline divider. Use inside a `<dl>` wrapper for
 * definition-list semantics.
 */
export function DataRow({ label, value, mono = false, className, ...props }: DataRowProps) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-4 border-b border-border py-3 last:border-b-0",
        className,
      )}
      {...props}
    >
      <dt className="shrink-0 font-mono text-[0.6875rem] leading-5 font-medium tracking-[0.1em] text-text-muted uppercase">
        {label}
      </dt>
      <dd
        className={cn(
          "min-w-0 text-right text-sm leading-5 text-text",
          mono && "font-mono text-[0.8125rem] text-text-secondary",
        )}
      >
        {value}
      </dd>
    </div>
  );
}
