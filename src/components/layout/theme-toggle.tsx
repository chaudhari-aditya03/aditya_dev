"use client";

import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ThemeToggleProps {
  className?: string;
}

/**
 * Icon-only theme toggle. The icon shows the theme it switches to (sun in dark
 * mode, moon in light mode); the accessible label describes the action.
 *
 * `resolvedTheme` is undefined on the server and during hydration, so the
 * first render is always the dark-default sun icon — identical markup on both
 * sides — then settles to the stored theme after mount.
 */
export function ThemeToggle({ className }: ThemeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme !== "light";
  const label = isDark ? "Switch to light theme" : "Switch to dark theme";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={label}
      title={label}
      className={cn(
        "group inline-flex size-11 shrink-0 items-center justify-center rounded-full",
        "text-text-secondary transition-colors duration-[var(--dur-fast)] ease-[var(--ease-snap-cubic)]",
        "hover:bg-surface-2 hover:text-text active:bg-surface-3",
        className,
      )}
    >
      {isDark ? (
        <Sun
          aria-hidden="true"
          className="size-[1.15rem] transition-transform duration-[var(--dur-base)] ease-[var(--ease-out-cubic)] group-hover:rotate-12 motion-reduce:transform-none"
          strokeWidth={1.75}
        />
      ) : (
        <Moon
          aria-hidden="true"
          className="size-[1.15rem] transition-transform duration-[var(--dur-base)] ease-[var(--ease-out-cubic)] group-hover:-rotate-12 motion-reduce:transform-none"
          strokeWidth={1.75}
        />
      )}
    </button>
  );
}
