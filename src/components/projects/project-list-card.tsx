import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Layers } from "lucide-react";
import { cn } from "@/lib/utils";
import { PROJECT_STAGE_BADGES, PROJECT_STAGE_LABELS } from "@/config/labels";
import type { ProjectSummaryDTO } from "@/features/projects/project.types";
import { Badge, TechTag } from "@/components/ui/badge";

export interface ProjectListCardProps {
  project: ProjectSummaryDTO;
  /** Human category label resolved from taxonomy on the server. */
  categoryName: string;
  /** 1-based display index. */
  index: number;
  className?: string;
}

const MAX_STACK_TAGS = 5;

/**
 * Horizontal Workbench Ledger row for the explorer's list view. Same honest
 * labels as `ProjectCard`: stage, sample, placeholder mockup, single stretched link.
 */
export function ProjectListCard({ project, categoryName, index, className }: ProjectListCardProps) {
  const thumbnail = project.thumbnail;
  const isPlaceholderImage = thumbnail?.isPlaceholder === true;
  const isSample = project.isSample === true;
  const visibleStack = project.techStack.slice(0, MAX_STACK_TAGS);
  const extraStack = Math.max(0, project.techStack.length - visibleStack.length);
  const alt = thumbnail
    ? isPlaceholderImage
      ? `Placeholder mockup for ${project.title}`
      : thumbnail.alt || project.title
    : "";

  return (
    <article
      className={cn(
        "group relative grid min-w-0 gap-4 overflow-hidden rounded-md border border-border bg-surface-1 p-3",
        "transition-[border-color,background-color] duration-[var(--dur-base)] ease-[var(--ease-out-cubic)]",
        "focus-within:border-accent-line hover:border-border-strong sm:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] sm:p-4",
        className,
      )}
    >
      <div className="relative aspect-[16/10] overflow-hidden rounded-sm border border-border bg-surface-2 sm:self-start">
        {thumbnail?.url ? (
          <Image
            src={thumbnail.url}
            alt={alt}
            fill
            sizes="(min-width: 1024px) 272px, (min-width: 640px) 40vw, 92vw"
            className="object-cover transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out-cubic)] group-hover:scale-[1.03] motion-reduce:transform-none"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex size-full items-center justify-center bg-gradient-to-br from-surface-1 via-surface-2 to-surface-3"
          >
            <Layers className="size-9 text-text-faint" strokeWidth={1.2} />
          </div>
        )}

        <div className="absolute inset-0 z-10 flex flex-wrap items-start justify-between gap-x-2 gap-y-1.5 p-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex h-6 items-center rounded-xs border border-border-strong bg-bg/80 px-2 font-mono text-[0.625rem] leading-none font-semibold tracking-[0.08em] text-text uppercase backdrop-blur-sm">
              {String(index).padStart(2, "0")}
            </span>
            <Badge
              variant={PROJECT_STAGE_BADGES[project.stage]}
              className="h-6 bg-bg/80 backdrop-blur-sm"
            >
              {PROJECT_STAGE_LABELS[project.stage]}
            </Badge>
          </div>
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

      <div className="flex min-w-0 flex-col px-1 pb-1 sm:py-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[0.6875rem] leading-none tracking-[0.06em] text-text-muted uppercase">
          <span className="text-accent-cyan">{categoryName}</span>
          {project.year ? (
            <>
              <span aria-hidden="true">·</span>
              <span>{project.year}</span>
            </>
          ) : null}
          {project.role ? (
            <>
              <span aria-hidden="true">·</span>
              <span>{project.role}</span>
            </>
          ) : null}
        </p>

        <h3 className="type-h3 mt-2.5 text-balance text-text">
          <Link
            href={`/projects/${project.slug}`}
            className="rounded-xs underline decoration-transparent underline-offset-[6px] transition-[text-decoration-color] duration-[var(--dur-base)] outline-none group-focus-within:underline group-focus-within:decoration-accent group-hover:underline group-hover:decoration-accent after:absolute after:inset-0 after:z-20 after:content-[''] focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus-ring"
          >
            {project.title}
            <ArrowUpRight
              aria-hidden="true"
              className="ml-1.5 inline size-4 align-baseline text-text-muted transition-[transform,color] duration-[var(--dur-fast)] ease-[var(--ease-snap-cubic)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-text motion-reduce:transform-none"
            />
          </Link>
        </h3>

        <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-text-secondary">
          {project.summary}
        </p>

        {visibleStack.length > 0 ? (
          <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
            {visibleStack.map((tech) => (
              <TechTag key={tech}>{tech}</TechTag>
            ))}
            {extraStack > 0 ? (
              <span className="inline-flex items-center rounded-xs px-1.5 py-1 font-mono text-[0.6875rem] leading-none tracking-[0.04em] text-text-muted">
                +{extraStack}
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="mt-auto flex items-center gap-1.5 pt-4 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.08em] text-accent-text uppercase">
          View case study
          <ArrowUpRight
            aria-hidden="true"
            className="size-3.5 transition-transform duration-[var(--dur-fast)] ease-[var(--ease-snap-cubic)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none"
          />
        </div>
      </div>
    </article>
  );
}
