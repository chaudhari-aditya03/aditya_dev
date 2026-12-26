import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { AccentText, type AccentTone } from "@/components/shared/accent-text";

export interface SectionHeadingProps {
  /** Numeric chapter index, e.g. "02". */
  index?: string;
  /** Uppercase mono kicker, e.g. "SELECTED WORK". */
  label: string;
  /** Display heading. Wrap words in *asterisks* for italic serif accents. */
  title: string;
  description?: string;
  /** Optional right-aligned link or control. */
  action?: ReactNode;
  /** Heading level for document outline. */
  as?: "h1" | "h2" | "h3";
  /**
   * `sans` (default): Manrope ExtraBold heading with a single serif italic accent.
   * `editorial`: serif-led moment reserved for quotes/editorial features.
   */
  variant?: "sans" | "editorial";
  /** Accent colour job for italic segments. Defaults to the lime signature. */
  tone?: AccentTone;
  id?: string;
  className?: string;
}

/**
 * Homepage/section header: mono index + kicker, sans display headline with a
 * budgeted serif italic accent, supporting copy spanning 8 columns, and an
 * optional action aligned to the bottom of 4 columns.
 */
export function SectionHeading({
  index,
  label,
  title,
  description,
  action,
  as: Heading = "h2",
  variant = "sans",
  tone = "lime",
  id,
  className,
}: SectionHeadingProps) {
  const kicker = index ? `${index} / ${label}` : label;

  return (
    <div className={cn("grid gap-6 md:grid-cols-12 md:items-end md:gap-6", className)}>
      <div className={cn(action ? "md:col-span-8" : "md:col-span-10")}>
        <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
          <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
          {kicker}
        </p>
        <Heading
          id={id}
          className={cn(
            "mt-4 text-balance text-text",
            variant === "editorial"
              ? "font-display text-display-2 font-normal"
              : "type-display-sans-1",
          )}
        >
          <AccentText text={title} tone={tone} />
        </Heading>
        {description ? (
          <p className="mt-4 max-w-[56ch] text-body-lg text-text-secondary">{description}</p>
        ) : null}
      </div>

      {action ? (
        <div className="flex flex-wrap items-center gap-3 md:col-span-4 md:justify-end md:pb-1.5">
          {action}
        </div>
      ) : null}
    </div>
  );
}
