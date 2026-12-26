import type { ComponentPropsWithRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Bento layout primitives: a 12-column grid from `md` up, with cells carrying
 * a framed mono header and padding. Spans come from a small fixed set — no
 * random masonry.
 */

export type BentoSpan = 3 | 4 | 5 | 6 | 7 | 8 | 12;

const spanClass: Record<BentoSpan, string> = {
  3: "md:col-span-3",
  4: "md:col-span-4",
  5: "md:col-span-5",
  6: "md:col-span-6",
  7: "md:col-span-7",
  8: "md:col-span-8",
  12: "md:col-span-12",
};

export interface BentoGridProps extends ComponentPropsWithRef<"div"> {
  children?: ReactNode;
}

export function BentoGrid({ className, children, ...props }: BentoGridProps) {
  return (
    <div
      className={cn("grid grid-cols-1 gap-4 md:grid-cols-12 md:gap-6 xl:gap-8", className)}
      {...props}
    >
      {children}
    </div>
  );
}

export interface BentoCellProps extends Omit<ComponentPropsWithRef<"section">, "children"> {
  /** Cell span on ≥768 px (12 = full row). */
  span?: BentoSpan;
  /** Two-digit index shown before the label (`01 / FRONTEND`). */
  index?: string;
  /** Uppercase mono header label. */
  label: string;
  /** Optional right-side header status (badge, count, link). */
  status?: ReactNode;
  /** Larger padding/type for the band's anchor cell. */
  anchor?: boolean;
  /** Signal tone for header accents; violet is limited to lab contexts. */
  tone?: "neutral" | "cyan" | "violet";
  children?: ReactNode;
}

const toneIndex: Record<NonNullable<BentoCellProps["tone"]>, string> = {
  neutral: "text-accent-cyan",
  cyan: "text-accent-cyan",
  violet: "text-accent-violet",
};

export function BentoCell({
  span = 12,
  index,
  label,
  status,
  anchor = false,
  tone = "neutral",
  className,
  children,
  ...props
}: BentoCellProps) {
  return (
    <section
      className={cn(
        "group/bento relative flex min-w-0 flex-col overflow-hidden rounded-sm border border-border bg-surface-1",
        spanClass[span],
        className,
      )}
      {...props}
    >
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border px-4 py-3 md:px-5">
        <p className="flex items-center gap-2 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.14em] text-text-muted uppercase">
          {index ? (
            <span className={toneIndex[tone]} aria-hidden="true">
              {index}
            </span>
          ) : null}
          {index ? <span aria-hidden="true">/</span> : null}
          <span>{label}</span>
        </p>
        {status ? <div className="flex shrink-0 items-center gap-2">{status}</div> : null}
      </header>
      <div className={cn("flex flex-1 flex-col p-4 md:p-5", anchor && "md:p-6")}>{children}</div>
    </section>
  );
}
