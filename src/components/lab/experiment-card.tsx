import Link from "next/link";
import { ArrowUpRight, FlaskConical } from "lucide-react";
import { categoryLabel } from "@/config/labels";
import { isAllowedDemoKey } from "@/config/demo-registry";
import type { ExperimentSummaryDTO } from "@/features/experiments/experiment.types";
import { formatLongDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { SmartImage } from "@/components/shared/smart-image";
import { Badge, TechTag } from "@/components/ui/badge";

export interface ExperimentCardProps {
  experiment: ExperimentSummaryDTO;
  categories: ReadonlyArray<{ slug: string; name: string }>;
  className?: string;
}

/** Lab experiment card for the gallery and related rows. */
export function ExperimentCard({ experiment, categories, className }: ExperimentCardProps) {
  const hasDemo = experiment.demoKey !== null && isAllowedDemoKey(experiment.demoKey);
  const publishedLabel = formatLongDate(experiment.publishedAt);

  return (
    <article
      className={cn(
        "group relative min-w-0 overflow-hidden rounded-md border border-border bg-surface-1",
        "transition-[border-color,box-shadow] duration-[var(--dur-fast)] ease-[var(--ease-snap-cubic)]",
        "hover:border-border-strong hover:shadow-panel",
        className,
      )}
    >
      <div className="relative">
        <SmartImage
          image={experiment.thumbnail}
          fallbackAlt={`${experiment.title} — experiment visual`}
          aspectClassName="aspect-[16/10]"
          sizes="(min-width: 1024px) 30vw, (min-width: 768px) 46vw, 100vw"
        />
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-wrap items-start justify-between gap-2 p-2.5">
          <span className="inline-flex items-center gap-1.5">
            {experiment.isSample ? (
              <Badge variant="sample" className="h-6 bg-bg/85 backdrop-blur-sm">
                Sample
              </Badge>
            ) : null}
            {experiment.thumbnail?.isPlaceholder ? (
              <Badge variant="placeholder" className="h-6 bg-bg/85 backdrop-blur-sm">
                Placeholder mockup
              </Badge>
            ) : null}
          </span>
          <span className="inline-flex h-6 items-center rounded-xs border border-border-strong bg-bg/85 px-2 font-mono text-[0.625rem] leading-none font-semibold tracking-[0.08em] text-text uppercase backdrop-blur-sm">
            {categoryLabel(categories, experiment.categorySlug)}
          </span>
        </div>
      </div>

      <div className="px-4 pt-4 pb-5">
        <div className="flex flex-wrap items-center gap-1.5">
          {hasDemo ? (
            <Badge variant="outline">
              <FlaskConical aria-hidden="true" className="size-3" />
              Interactive demo
            </Badge>
          ) : (
            <Badge variant="outline">Write-up</Badge>
          )}
          {publishedLabel ? (
            <span className="font-mono text-[0.625rem] tracking-[0.08em] text-text-muted uppercase">
              {publishedLabel}
            </span>
          ) : null}
        </div>

        <h3 className="mt-3 font-sans text-xl leading-snug font-bold tracking-[-0.02em] text-text">
          <Link
            href={`/lab/experiments/${experiment.slug}`}
            className="rounded-xs outline-none group-hover:underline group-hover:decoration-accent group-hover:underline-offset-[6px] after:absolute after:inset-0 after:z-20 after:content-[''] focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus-ring"
          >
            {experiment.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-text-secondary">
          {experiment.summary}
        </p>

        {experiment.techStack.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {experiment.techStack.slice(0, 4).map((tech) => (
              <TechTag key={tech}>{tech}</TechTag>
            ))}
            {experiment.techStack.length > 4 ? (
              <span className="inline-flex items-center font-mono text-[0.625rem] text-text-muted">
                +{experiment.techStack.length - 4}
              </span>
            ) : null}
          </div>
        ) : null}

        <p className="mt-4 inline-flex items-center gap-1.5 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.08em] text-accent-text uppercase">
          Open experiment
          <ArrowUpRight
            aria-hidden="true"
            className="size-3.5 transition-transform duration-[var(--dur-fast)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none"
          />
        </p>
      </div>
    </article>
  );
}
