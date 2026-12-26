import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Decorative wrapper that adds a subtle scroll-linked reveal via CSS
 * `animation-timeline: view()`. Content stays fully visible without JS, on
 * unsupported browsers, and under `prefers-reduced-motion`.
 */
export function Reveal({ className, ...props }: ComponentPropsWithRef<"div">) {
  return <div className={cn("reveal-up", className)} {...props} />;
}
