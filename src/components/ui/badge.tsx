import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentPropsWithRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

const badgeStyles = cva(
  [
    "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xs border",
    "px-2 py-1 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.08em] uppercase",
  ].join(" "),
  {
    variants: {
      variant: {
        neutral: "border-border bg-surface-2 text-text-secondary",
        outline: "border-border-strong bg-transparent text-text-secondary",
        accent: "border-accent-line bg-accent-soft text-accent-text",
        /** Cyan data/runtime metadata (values, counts, live readouts). */
        data: "border-accent-cyan-line bg-accent-cyan-soft text-accent-cyan",
        /** Cyan live/readout marker — always paired with a text label. */
        live: "border-accent-cyan-line bg-accent-cyan-soft text-accent-cyan",
        /** Violet lab/experiment marker — at most one per major section. */
        experiment: "border-accent-violet-line bg-accent-violet-soft text-accent-violet",
        info: "border-info/40 bg-info/10 text-info",
        success: "border-success/40 bg-success/10 text-success",
        warning: "border-warning/45 bg-warning/10 text-warning",
        danger: "border-danger/45 bg-danger/10 text-danger",
        /** Sample content must always be visibly labeled. */
        sample: "border-dashed border-warning/70 bg-warning/10 text-warning",
        placeholder: "border-dashed border-border-strong bg-transparent text-text-muted",
        stage: "border-accent-line bg-accent-soft text-accent-text",
        "stage-muted": "border-border bg-surface-2 text-text-secondary",
        beginner: "border-info/40 bg-info/10 text-info",
        intermediate: "border-warning/45 bg-warning/10 text-warning",
        advanced: "border-danger/45 bg-danger/10 text-danger",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  },
);

export type BadgeVariant = NonNullable<VariantProps<typeof badgeStyles>["variant"]>;

export interface BadgeProps extends ComponentPropsWithRef<"span"> {
  variant?: BadgeVariant;
}

export function Badge({ variant = "neutral", className, ...props }: BadgeProps) {
  return <span className={cn(badgeStyles({ variant }), className)} {...props} />;
}

export interface TechTagProps extends ComponentPropsWithRef<"span"> {
  /** Optional leading icon or marker (kept decorative). */
  children: ReactNode;
}

/** Compact monospaced technology tag. */
export function TechTag({ className, children, ...props }: TechTagProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-xs bg-surface-2 px-2 py-1 font-mono text-[0.6875rem] leading-none tracking-[0.04em] text-text-secondary",
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export type StatusKind = "open" | "limited" | "closed" | "info";

const statusDotStyles: Record<StatusKind, string> = {
  open: "bg-accent",
  limited: "bg-warning",
  closed: "bg-text-faint",
  info: "bg-info",
};

export interface StatusPillProps extends ComponentPropsWithRef<"span"> {
  status?: StatusKind;
  children: ReactNode;
}

/**
 * Availability/status indicator: always a dot plus text (never color alone).
 * Only the `open` state pulses, and it stops under reduced motion.
 */
export function StatusPill({ status = "open", className, children, ...props }: StatusPillProps) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-2 rounded-pill border border-border bg-surface-1/80 px-3 py-1.5",
        "font-mono text-[0.6875rem] leading-none font-medium tracking-[0.1em] text-text-secondary uppercase",
        className,
      )}
      {...props}
    >
      <span aria-hidden="true" className="relative flex size-1.5 shrink-0">
        {status === "open" && (
          <span className="absolute inline-flex size-full animate-pulse-dot rounded-full bg-accent motion-reduce:hidden" />
        )}
        <span
          className={cn("relative inline-flex size-1.5 rounded-full", statusDotStyles[status])}
        />
      </span>
      {children}
    </span>
  );
}

const difficultyVariant: Record<"beginner" | "intermediate" | "advanced", BadgeVariant> = {
  beginner: "beginner",
  intermediate: "intermediate",
  advanced: "advanced",
};

/** Difficulty badge with fixed, consistent labels. */
export function DifficultyBadge({
  level,
  className,
}: {
  level: keyof typeof difficultyVariant;
  className?: string;
}) {
  return (
    <Badge variant={difficultyVariant[level]} className={className}>
      {level}
    </Badge>
  );
}
