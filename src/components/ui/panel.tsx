import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentPropsWithRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

const panelStyles = cva("rounded-sm border border-border bg-surface-1", {
  variants: {
    padding: {
      none: "p-0",
      sm: "p-4",
      md: "p-5 sm:p-6",
      lg: "p-6 md:p-10",
    },
  },
  defaultVariants: {
    padding: "md",
  },
});

export interface PanelProps
  extends ComponentPropsWithRef<"div">, VariantProps<typeof panelStyles> {}

/** Calm content surface: 1 px hairline, 4 px radius, no shadow, no glass. */
export function Panel({ padding = "md", className, ...props }: PanelProps) {
  return <div className={cn(panelStyles({ padding }), className)} {...props} />;
}

export interface EditorialPanelProps extends ComponentPropsWithRef<"div"> {
  /** Adds the signature lime crop marks at top-left and bottom-right. */
  ticks?: boolean;
  /** Adds a 1 px lime signal line along the top edge. */
  signal?: boolean;
  padding?: "md" | "lg";
  children?: ReactNode;
}

/** Large editorial surface for CTAs, focus lists, and pull-quote moments. */
export function EditorialPanel({
  ticks = true,
  signal = false,
  padding = "lg",
  className,
  children,
  ...props
}: EditorialPanelProps) {
  return (
    <div
      className={cn(
        "relative rounded-sm border border-border bg-surface-1",
        padding === "lg" ? "p-6 md:p-10" : "p-5 sm:p-6",
        ticks && "corner-ticks",
        className,
      )}
      {...props}
    >
      {signal && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-accent via-accent-line to-transparent"
        />
      )}
      {children}
    </div>
  );
}
