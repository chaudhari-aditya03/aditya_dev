import { cn, splitAccentText } from "@/lib/utils";

export type AccentTone = "lime" | "cyan" | "violet";

const toneClassName: Record<AccentTone, string> = {
  lime: "text-accent-text",
  cyan: "text-accent-cyan",
  violet: "text-accent-violet",
};

interface AccentTextProps {
  /** Text where `*segments*` are rendered as italic editorial accents. */
  text: string;
  /** Accent colour job. Lime is the signature; cyan/violet only where their meaning applies. */
  tone?: AccentTone;
  /** Optional override classes for the accent wrapper (rarely needed). */
  className?: string;
}

/**
 * Safe, tiny accent parser for headings and labels.
 * Only `*single-asterisk*` spans become italic serif accents; all other text is escaped by React.
 */
export function AccentText({ text, tone = "lime", className }: AccentTextProps) {
  return (
    <>
      {splitAccentText(text).map((segment, index) =>
        segment.accent ? (
          <em
            key={`${index}-${segment.text}`}
            className={cn("font-display font-normal italic", toneClassName[tone], className)}
          >
            {segment.text}
          </em>
        ) : (
          <span key={`${index}-${segment.text}`}>{segment.text}</span>
        ),
      )}
    </>
  );
}
