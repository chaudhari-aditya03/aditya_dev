import { ChevronDown } from "lucide-react";
import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils";

export interface SelectProps extends ComponentPropsWithRef<"select"> {
  wrapperClassName?: string;
}

export function Select({ className, wrapperClassName, children, ...props }: SelectProps) {
  return (
    <div className={cn("relative", wrapperClassName)}>
      <select
        className={cn(
          "h-11 w-full appearance-none rounded-sm border border-border-strong bg-surface-1 pr-10 pl-3.5 text-[0.9375rem] text-text",
          "transition-[border-color,background-color] duration-[var(--dur-fast)] ease-[var(--ease-snap-cubic)]",
          "hover:border-text-faint/80",
          "focus:border-accent-line",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-line/70",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "aria-invalid:border-danger aria-invalid:hover:border-danger",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-text-muted"
      />
    </div>
  );
}
