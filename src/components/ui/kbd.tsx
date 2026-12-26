import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils";

/** Keyboard shortcut token. */
export function Kbd({ className, ...props }: ComponentPropsWithRef<"kbd">) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center gap-0.5 rounded-xs border border-border-strong bg-surface-2 px-1.5",
        "font-mono text-[0.6875rem] leading-none font-medium text-text-muted",
        className,
      )}
      {...props}
    />
  );
}
