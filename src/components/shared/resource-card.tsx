import Link from "next/link";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { DIFFICULTY_LABELS, LEARNING_KIND_BADGES, LEARNING_KIND_LABELS } from "@/config/labels";
import type { LearningResourceSummaryDTO } from "@/features/learning/learning.types";
import { Badge } from "@/components/ui/badge";

export interface ResourceCardProps {
  resource: LearningResourceSummaryDTO;
  /** Human category name resolved from taxonomy on the server. */
  categoryName: string;
  className?: string;
}

/**
 * Compact learning resource card used on the homepage and learning hub.
 * Single stretched link; kind and difficulty badges stay in HTML.
 */
export function ResourceCard({ resource, categoryName, className }: ResourceCardProps) {
  return (
    <article
      className={cn(
        "group relative flex min-w-0 flex-col rounded-sm border border-border bg-surface-1 p-4 transition-[border-color,background-color] duration-[var(--dur-fast)] hover:border-border-strong hover:bg-surface-2/60 sm:p-5",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant={LEARNING_KIND_BADGES[resource.kind]}>
          {LEARNING_KIND_LABELS[resource.kind]}
        </Badge>
        <Badge variant="outline">{DIFFICULTY_LABELS[resource.difficulty]}</Badge>
        {resource.isSample ? <Badge variant="sample">Sample</Badge> : null}
      </div>

      <p className="mt-3 font-mono text-[0.625rem] leading-none tracking-[0.08em] text-text-muted uppercase">
        {categoryName}
      </p>

      <h3 className="mt-2 text-base leading-snug font-semibold tracking-[-0.01em] text-balance text-text sm:text-[1.0625rem]">
        <Link
          href={`/learning/${resource.slug}`}
          className="rounded-xs underline decoration-transparent underline-offset-4 transition-colors duration-[var(--dur-fast)] outline-none group-hover:underline group-hover:decoration-accent after:absolute after:inset-0 after:z-10 after:content-[''] focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus-ring"
        >
          {resource.title}
        </Link>
      </h3>

      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-text-secondary">
        {resource.summary}
      </p>

      <div className="mt-auto flex items-center justify-between gap-3 pt-4">
        <span className="inline-flex items-center gap-1.5 font-mono text-[0.6875rem] leading-none tracking-[0.04em] text-accent-cyan">
          <BookOpen aria-hidden="true" className="size-3.5" />
          {resource.estimatedReadMinutes} min read
        </span>
        <ArrowUpRight
          aria-hidden="true"
          className="size-4 text-text-muted transition-[transform,color] duration-[var(--dur-fast)] ease-[var(--ease-snap-cubic)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-text motion-reduce:transform-none"
        />
      </div>
    </article>
  );
}
