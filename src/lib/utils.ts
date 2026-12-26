import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * Tailwind Merge configured for the ADITYA.DEV design tokens.
 * Registering custom scales prevents conflicting utilities (for example
 * `text-body` vs `text-accent-text`) from being treated as the same class group.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: [
        "hero-display",
        "display-sans-1",
        "display-sans-2",
        "display-1",
        "display-2",
        "display-3",
        "h3",
        "body-lg",
        "body",
        "body-sm",
        "label",
        "mono-sm",
        "code",
        "quote",
      ],
      radius: ["xs", "sm", "md", "lg", "pill"],
      shadow: ["panel", "float", "glow"],
      ease: ["out", "snap"],
      animate: [
        "pulse-dot",
        "caret-blink",
        "shimmer",
        "route-progress",
        "dialog-in",
        "dialog-out",
        "overlay-in",
        "overlay-out",
      ],
    },
  },
});

/** Merge class names with Tailwind conflict resolution. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export interface AccentSegment {
  text: string;
  accent: boolean;
}

/**
 * Split a lightweight `*accent*` string into plain and italic segments.
 * Double-asterisk `**bold**` spans stay literal, and nothing is parsed as
 * Markdown or HTML — only single asterisks create accents.
 */
export function splitAccentText(input: string): AccentSegment[] {
  return input
    .split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)
    .filter((part) => part.length > 0)
    .map((part) => {
      const isDoubleAsterisk = part.length > 4 && part.startsWith("**") && part.endsWith("**");
      const isAccent =
        !isDoubleAsterisk && part.length > 2 && part.startsWith("*") && part.endsWith("*");

      return isAccent ? { text: part.slice(1, -1), accent: true } : { text: part, accent: false };
    });
}
