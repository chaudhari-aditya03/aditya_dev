import { ListTree } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TocEntry } from "@/lib/markdown";

export interface TableOfContentsProps {
  entries: TocEntry[];
  /** Accessible name for the navigation landmark. */
  label?: string;
}

function TocList({ entries }: { entries: TocEntry[] }) {
  return (
    <ul className="space-y-1">
      {entries.map((entry, index) => (
        <li key={`${entry.id}-${index}`} className={cn(entry.level >= 3 && "pl-4")}>
          <a
            href={`#${entry.id}`}
            className="inline-flex min-h-8 items-center rounded-xs text-sm leading-snug text-text-secondary underline decoration-transparent underline-offset-4 transition-colors hover:text-accent-text hover:decoration-accent-line focus-visible:text-accent-text"
          >
            {entry.text}
          </a>
        </li>
      ))}
    </ul>
  );
}

/**
 * Long-form table of contents: a collapsible `<details>` on small screens and
 * a sticky rail on desktop. Anchors match `MarkdownRenderer` heading IDs
 * (both use the shared heading slugger).
 */
export function TableOfContents({ entries, label = "Table of contents" }: TableOfContentsProps) {
  if (entries.length === 0) return null;

  return (
    <>
      <details className="rounded-md border border-border bg-surface-1 px-4 py-3 lg:hidden">
        <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-text uppercase [&::-webkit-details-marker]:hidden">
          <ListTree aria-hidden="true" className="size-4 text-accent-text" />
          {label} ({entries.length})
        </summary>
        <nav aria-label={label} className="pt-2">
          <TocList entries={entries} />
        </nav>
      </details>

      <div className="hidden lg:sticky lg:top-28 lg:block">
        <p className="flex items-center gap-2 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-text-muted uppercase">
          <ListTree aria-hidden="true" className="size-3.5 text-accent-text" />
          {label}
        </p>
        <nav aria-label={label} className="mt-4 border-l border-border pl-4">
          <TocList entries={entries} />
        </nav>
      </div>
    </>
  );
}
