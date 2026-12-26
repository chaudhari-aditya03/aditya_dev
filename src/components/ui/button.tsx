import { ArrowRight, Loader2 } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentPropsWithRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

const buttonBase = [
  "group/button relative inline-flex shrink-0 select-none items-center justify-center gap-2",
  "rounded-sm font-sans font-semibold whitespace-nowrap",
  "transition-[color,background-color,border-color,box-shadow] duration-[var(--dur-fast)] ease-[var(--ease-snap-cubic)]",
  "disabled:pointer-events-none disabled:opacity-45",
  "aria-disabled:pointer-events-none aria-disabled:opacity-45",
].join(" ");

const buttonVariantStyles = cva("", {
  variants: {
    variant: {
      primary:
        "bg-accent text-accent-ink shadow-[0_12px_32px_-20px_color-mix(in_srgb,var(--accent)_80%,transparent)] hover:bg-accent-hover active:bg-accent",
      secondary:
        "border border-border-strong bg-transparent text-text hover:border-text-muted hover:bg-surface-2 active:bg-surface-3",
      ghost:
        "bg-transparent text-text-secondary hover:bg-surface-2 hover:text-text active:bg-surface-3",
      signal:
        "bg-transparent px-0 text-accent-text underline decoration-accent-line underline-offset-[6px] hover:text-accent-hover hover:decoration-accent",
      danger:
        "border border-danger/55 bg-transparent text-danger hover:border-danger hover:bg-danger/10 active:bg-danger/15",
      link: "h-auto rounded-xs bg-transparent p-0 font-normal text-accent-text underline decoration-accent-line underline-offset-4 hover:decoration-accent",
    },
  },
  defaultVariants: {
    variant: "primary",
  },
});

const buttonSizeStyles = cva("", {
  variants: {
    size: {
      sm: "h-9 px-3.5 text-[0.8125rem] leading-none",
      md: "h-11 px-5 text-sm leading-none",
      lg: "h-13 px-6 text-[0.9375rem] leading-none",
      icon: "size-11 p-0",
    },
  },
  defaultVariants: {
    size: "md",
  },
});

export type ButtonVariant = NonNullable<VariantProps<typeof buttonVariantStyles>["variant"]>;
export type ButtonSize = NonNullable<VariantProps<typeof buttonSizeStyles>["size"]>;

export function buttonStyles(
  options: {
    variant?: ButtonVariant;
    size?: ButtonSize;
    className?: string;
  } = {},
): string {
  const { variant = "primary", size = "md", className } = options;
  const isInline = variant === "signal" || variant === "link";

  return cn(
    buttonBase,
    buttonVariantStyles({ variant }),
    isInline ? null : buttonSizeStyles({ size }),
    className,
  );
}

export interface ButtonProps
  extends
    Omit<ComponentPropsWithRef<"button">, "children">,
    VariantProps<typeof buttonVariantStyles>,
    VariantProps<typeof buttonSizeStyles> {
  children?: ReactNode;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  /** Shows a spinner, keeps the button's width, and disables interactions. */
  loading?: boolean;
  /** Appends a trailing arrow that nudges right on hover. */
  arrow?: boolean;
}

const arrowClassName =
  "size-4 transition-transform duration-[var(--dur-fast)] ease-[var(--ease-snap-cubic)] group-hover/button:translate-x-[3px] motion-reduce:transform-none";

/**
 * Workspace button primitive. Defaults to `type="button"` so it never
 * accidentally submits a form. Use `buttonStyles()` for link-styled CTAs.
 */
export function Button({
  variant,
  size,
  loading = false,
  arrow = false,
  leftIcon,
  rightIcon,
  className,
  children,
  disabled,
  type = "button",
  ref,
  ...props
}: ButtonProps) {
  const variantValue = variant ?? "primary";
  const sizeValue = size ?? "md";
  const isBusy = loading;

  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        buttonStyles({ variant: variantValue, size: sizeValue }),
        isBusy && "cursor-wait",
        className,
      )}
      disabled={disabled || isBusy}
      aria-busy={isBusy || undefined}
      {...props}
    >
      {isBusy ? (
        <Loader2 aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />
      ) : (
        leftIcon
      )}
      {children !== undefined && children !== null ? (
        <span className="inline-flex items-center gap-2">{children}</span>
      ) : null}
      {!isBusy &&
        (arrow ? <ArrowRight aria-hidden="true" className={arrowClassName} /> : rightIcon)}
    </button>
  );
}
