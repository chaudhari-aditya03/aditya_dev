import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils";

export type InputProps = ComponentPropsWithRef<"input">;

export function Input({ className, type = "text", ...props }: InputProps) {
  return (
    <input
      type={type}
      className={cn(
        "h-11 w-full rounded-sm border border-border-strong bg-surface-1 px-3.5 text-[0.9375rem] text-text",
        "placeholder:text-text-faint",
        "transition-[border-color,background-color] duration-[var(--dur-fast)] ease-[var(--ease-snap-cubic)]",
        "hover:border-text-faint/80",
        "focus:border-accent-line",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-line/70",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "aria-invalid:border-danger aria-invalid:hover:border-danger",
        className,
      )}
      {...props}
    />
  );
}
