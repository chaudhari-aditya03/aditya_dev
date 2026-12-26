import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Layers } from "lucide-react";
import { cn } from "@/lib/utils";
import { PROJECT_STAGE_BADGES, PROJECT_STAGE_LABELS } from "@/config/labels";
import type { ProjectSummaryDTO } from "@/features/projects/project.types";
import { Badge, TechTag } from "@/components/ui/badge";

export type ProjectCardVariant = "anchor" | "compact";

export interface ProjectCardProps {
  project: ProjectSummaryDTO;
  /** Human category label (already resolved from taxonomy on the server). */
  categoryName: string;
  /** 1-based display index used in the media badge (`01`). */
  index: number;
  variant?: ProjectCardVariant;
  className?: string;
  /** Grid/list variant hooks for later explorer pages. */
  sizes?: string;
}

const MAX_STACK_TAGS = 3;

/**
 * Workbench Ledger project card: media frame with HTML badges (stage, Sample,
 * PLACEHOLDER MOCKUP), meta row, title (single stretched link), summary,
 * compact stack row, and a visible footer prompt. Never fakes a screenshot.
 */
export function ProjectCard({
  project,
  categoryName,
  index,
  variant = "compact",
  className,
  sizes = "(min-width: 1280px) 52vw, (min-width: 768px) 90vw, 100vw",
}: ProjectCardProps) {
  const isAnchor = variant === "anchor";
  const isSample = project.isSample === true;
  const thumbnail = project.thumbnail;
  const isPlaceholderImage = thumbnail?.isPlaceholder === true;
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
        "group relative flex min-w-0 flex-col overflow-hidden rounded-md border border-border bg-surface-1",
        "transition-[border-color,background-color] duration-[var(--dur-base)] ease-[var(--ease-out-cubic)]",
        "focus-within:border-accent-line hover:border-border-strong",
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
            <Layers className="size-10 text-text-faint" strokeWidth={1.2} />
          </div>
        )}

        {/* Badges sit in HTML above the media frame, never baked into the art. */}
        <div className="absolute inset-0 z-10 flex flex-wrap items-start justify-between gap-x-2 gap-y-1.5 p-3">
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

      <div
        className={cn(
          "flex flex-1 flex-col px-4 pt-4 pb-4 sm:px-5",
          isAnchor ? "sm:pt-5 sm:pb-5" : "sm:pb-4",
        )}
      >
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

        <h3
          className={cn(
            "mt-3 text-balance text-text",
            isAnchor ? "type-display-sans-2" : "type-h3",
          )}
        >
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

        <p
          className={cn(
            "mt-2.5 line-clamp-3 text-text-secondary",
            isAnchor ? "max-w-[58ch] text-[0.9375rem] leading-relaxed" : "text-sm leading-relaxed",
          )}
        >
          {project.summary}
        </p>

        {visibleStack.length > 0 ? (
          <div className="mt-4 flex flex-wrap items-center gap-1.5">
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

        <div className="mt-auto flex items-center gap-1.5 pt-5 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.08em] text-accent-text uppercase">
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
