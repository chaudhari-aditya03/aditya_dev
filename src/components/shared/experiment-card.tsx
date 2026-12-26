import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ExperimentSummaryDTO } from "@/features/experiments/experiment.types";
import { Badge } from "@/components/ui/badge";

export interface ExperimentCardProps {
  experiment: ExperimentSummaryDTO;
  /** Human category label resolved from taxonomy on the server. */
  categoryName: string;
  className?: string;
  sizes?: string;
}

/**
 * Lab experiment card. Violet is the lab/experiment accent and appears on the
 * `Experiment` badge only; Sample / PLACEHOLDER MOCKUP labels stay honest.
 */
export function ExperimentCard({
  experiment,
  categoryName,
  className,
  sizes = "(min-width: 1280px) 30vw, (min-width: 768px) 46vw, 100vw",
}: ExperimentCardProps) {
  const thumbnail = experiment.thumbnail;
  const isPlaceholderImage = thumbnail?.isPlaceholder === true;
  const isSample = experiment.isSample === true;
  const alt = thumbnail
    ? isPlaceholderImage
      ? `Placeholder mockup for ${experiment.title}`
      : thumbnail.alt || experiment.title
    : "";
  const ctaLabel = experiment.demoKey ? "Try the demo" : "Open experiment";

  return (
    <article
      className={cn(
        "group relative flex min-w-0 flex-col overflow-hidden rounded-md border border-border bg-surface-1",
        "transition-colors duration-[var(--dur-base)] focus-within:border-accent-violet-line hover:border-accent-violet-line",
        className,
      )}
    >
      <div className="relative m-2 mb-0 aspect-[16/10] overflow-hidden rounded-sm border border-border bg-surface-2">
        {thumbnail?.url ? (
          <Image
            src={thumbnail.url}
            alt={alt}
            fill
            sizes={sizes}
            className="object-cover transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out-cubic)] group-hover:scale-[1.03] motion-reduce:transform-none"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex size-full items-center justify-center bg-gradient-to-br from-surface-1 via-surface-2 to-surface-3"
          >
            <FlaskConical className="size-9 text-text-faint" strokeWidth={1.2} />
          </div>
        )}
        <div className="absolute inset-0 z-10 flex flex-wrap items-start justify-between gap-2 p-2.5">
          <Badge variant="experiment" className="h-6 bg-bg/85 backdrop-blur-sm">
            Experiment
          </Badge>
          {isSample || isPlaceholderImage ? (
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              {isSample ? (
                <Badge variant="sample" className="h-6 bg-bg/85 backdrop-blur-sm">
                  Sample
                </Badge>
              ) : null}
              {isPlaceholderImage ? (
                <Badge variant="placeholder" className="h-6 bg-bg/85 backdrop-blur-sm">
                  Placeholder mockup
                </Badge>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="font-mono text-[0.625rem] leading-none tracking-[0.08em] text-text-muted uppercase">
          {categoryName}
        </p>
        <h3 className="mt-2.5 text-[1.0625rem] leading-snug font-semibold tracking-[-0.01em] text-balance text-text">
          <Link
            href={`/lab/experiments/${experiment.slug}`}
            className="rounded-xs underline decoration-transparent underline-offset-4 transition-colors outline-none group-hover:underline group-hover:decoration-accent-violet after:absolute after:inset-0 after:z-20 after:content-[''] focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus-ring"
          >
            {experiment.title}
            <ArrowUpRight
              aria-hidden="true"
              className="ml-1 inline size-3.5 align-baseline text-text-muted transition-transform duration-[var(--dur-fast)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-violet motion-reduce:transform-none"
            />
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-text-secondary">
          {experiment.summary}
        </p>
        <p className="mt-3.5 inline-flex items-center gap-1.5 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.06em] text-accent-violet uppercase">
          {ctaLabel}
          <ArrowUpRight
            aria-hidden="true"
            className="size-3.5 transition-transform duration-[var(--dur-fast)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none"
          />
        </p>
      </div>
    </article>
  );
}
