import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils";

export type TextareaProps = ComponentPropsWithRef<"textarea">;

export function Textarea({ className, rows = 4, ...props }: TextareaProps) {
  return (
    <textarea
      rows={rows}
      className={cn(
        "min-h-28 w-full resize-y rounded-sm border border-border-strong bg-surface-1 px-3.5 py-3 text-[0.9375rem] leading-relaxed text-text",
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
