import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";
import { SITE_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

export interface LogoProps extends Omit<ComponentPropsWithoutRef<"a">, "href" | "children"> {
  href?: string;
  /** Render as plain text instead of a link (e.g., splash/loading states). */
  asText?: boolean;
}

/**
 * Wordmark: ADITYA.DEV in mono semibold, with the dot as the only lime character.
 */
export function Logo({ href = "/", asText = false, className, ...props }: LogoProps) {
  const wordmark = (
    <span className="font-mono text-[0.9375rem] leading-none font-semibold tracking-[-0.01em] text-text uppercase">
      ADITYA
      <span className="text-accent-text">.</span>
      DEV
    </span>
  );

  if (asText) {
    return (
      <span className={cn("inline-flex items-center", className)} aria-label={SITE_NAME}>
        {wordmark}
      </span>
    );
  }

  return (
    <Link
      href={href}
      aria-label={`${SITE_NAME} — home`}
      className={cn("inline-flex items-center rounded-xs", className)}
      {...props}
    >
      {wordmark}
    </Link>
  );
}
