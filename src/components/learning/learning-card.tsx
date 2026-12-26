import Link from "next/link";
import { ArrowUpRight, Clock3, Map } from "lucide-react";
import { categoryLabel, LEARNING_KIND_LABELS } from "@/config/labels";
import type { LearningResourceSummaryDTO } from "@/features/learning/learning.types";
import { cn } from "@/lib/utils";
import { Badge, DifficultyBadge, TechTag } from "@/components/ui/badge";

export interface LearningCardProps {
  resource: LearningResourceSummaryDTO;
  categories: ReadonlyArray<{ slug: string; name: string }>;
  className?: string;
}

/** Learning hub resource card (roadmaps get a route marker). */
export function LearningCard({ resource, categories, className }: LearningCardProps) {
  const isRoadmap = resource.kind === "roadmap";

  return (
    <article
      className={cn(
        "group relative min-w-0 rounded-md border border-border bg-surface-1 p-5",
        "transition-[border-color,box-shadow] duration-[var(--dur-fast)] ease-[var(--ease-snap-cubic)]",
        "hover:border-border-strong hover:shadow-panel",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant={isRoadmap ? "accent" : "outline"}>
          {isRoadmap ? <Map aria-hidden="true" className="size-3" /> : null}
          {LEARNING_KIND_LABELS[resource.kind]}
        </Badge>
        <DifficultyBadge level={resource.difficulty} />
        {resource.featured ? <Badge variant="accent">Featured</Badge> : null}
        {resource.isSample ? <Badge variant="sample">Sample</Badge> : null}
      </div>

      <h3 className="mt-4 font-sans text-xl leading-snug font-bold tracking-[-0.02em] text-text">
        <Link
          href={`/learning/${resource.slug}`}
          className="rounded-xs outline-none group-hover:underline group-hover:decoration-accent group-hover:underline-offset-[6px] after:absolute after:inset-0 after:z-20 after:content-[''] focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus-ring"
        >
          {resource.title}
        </Link>
      </h3>
      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-text-secondary">
        {resource.summary}
      </p>

      <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[0.625rem] leading-none tracking-[0.08em] text-text-muted uppercase">
        <span>{categoryLabel(categories, resource.categorySlug)}</span>
        <span className="inline-flex items-center gap-1">
          <Clock3 aria-hidden="true" className="size-3" />
          {resource.estimatedReadMinutes} min
        </span>
      </p>

      {resource.tags.length > 0 ? (
        <div className="relative z-30 mt-4 flex flex-wrap gap-1.5">
          {resource.tags.slice(0, 4).map((tag) => (
            <TechTag key={tag}>{tag}</TechTag>
          ))}
        </div>
      ) : null}

      <p className="mt-5 inline-flex items-center gap-1.5 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.08em] text-accent-text uppercase">
        {isRoadmap ? "Open roadmap" : "Read the note"}
        <ArrowUpRight
          aria-hidden="true"
          className="size-3.5 transition-transform duration-[var(--dur-fast)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none"
        />
      </p>
    </article>
  );
}
