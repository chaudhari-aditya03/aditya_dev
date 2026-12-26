"use client";

import { useMemo, useState } from "react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ProjectStage } from "@/features/projects/project.types";
import { ProjectCard, type ProjectCardVariant } from "@/components/shared/project-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export interface ShowcaseProject {
  id: string;
  title: string;
  slug: string;
  summary: string;
  categorySlug: string;
  categoryName: string;
  tags: string[];
  techStack: string[];
  thumbnail: {
    url: string;
    alt: string;
    isPlaceholder: boolean;
    width?: number;
    height?: number;
  } | null;
  stage: ProjectStage;
  stageNote: string | null;
  role: string | null;
  year: string | null;
  featured: boolean;
  publishedAt: string | null;
  isSample: boolean;
  noIndex: boolean;
}

export interface ShowcaseCategory {
  slug: string;
  name: string;
}

interface Slot {
  md: string;
  xl: string;
  variant: ProjectCardVariant;
}

function slotFor(index: number, count: number): Slot {
  if (count === 1) {
    return { md: "md:col-span-12", xl: "xl:col-span-12", variant: "anchor" };
  }
  if (count === 2) {
    return { md: "md:col-span-6", xl: "xl:col-span-6", variant: "compact" };
  }
  if (count === 3) {
    if (index === 0) return { md: "md:col-span-12", xl: "xl:col-span-7", variant: "anchor" };
    if (index === 1) return { md: "md:col-span-6", xl: "xl:col-span-5", variant: "compact" };
    return { md: "md:col-span-12", xl: "xl:col-span-12", variant: "anchor" };
  }
  if (index === 0) return { md: "md:col-span-12", xl: "xl:col-span-7", variant: "anchor" };
  if (index === 1) return { md: "md:col-span-6", xl: "xl:col-span-5", variant: "compact" };
  if (index === 2) return { md: "md:col-span-6", xl: "xl:col-span-5", variant: "compact" };
  if (index === 3) return { md: "md:col-span-12", xl: "xl:col-span-7", variant: "anchor" };
  return { md: "md:col-span-6", xl: "xl:col-span-6", variant: "compact" };
}

const MAX_FILTER_CHIPS = 5;

export interface ProjectShowcaseClientProps {
  projects: ShowcaseProject[];
  categories: ShowcaseCategory[];
}

/**
 * Client filter layer over the server-provided showcase set. Only categories
 * actually present in the data get chips; filtering never invents projects.
 */
export function ProjectShowcaseClient({ projects, categories }: ProjectShowcaseClientProps) {
  const [active, setActive] = useState<string>("all");

  const presentCategories = useMemo(() => {
    const slugs: string[] = [];
    for (const project of projects) {
      if (!slugs.includes(project.categorySlug)) slugs.push(project.categorySlug);
    }
    return slugs.slice(0, MAX_FILTER_CHIPS).map((slug) => ({
      slug,
      name: categories.find((category) => category.slug === slug)?.name ?? slug,
    }));
  }, [categories, projects]);

  const filtered = useMemo(
    () =>
      active === "all" ? projects : projects.filter((project) => project.categorySlug === active),
    [active, projects],
  );

  const activeName = presentCategories.find((category) => category.slug === active)?.name;

  if (projects.length === 0) return null;

  return (
    <div className="mt-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Filter featured projects by category"
          className="-mx-[clamp(20px,4vw,64px)] flex [scrollbar-width:none] items-center gap-2 overflow-x-auto px-[clamp(20px,4vw,64px)] pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
        >
          <button
            type="button"
            aria-pressed={active === "all"}
            onClick={() => setActive("all")}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-pill border px-4 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.08em] uppercase transition-colors duration-[var(--dur-fast)]",
              active === "all"
                ? "border-accent-line bg-accent-soft text-accent-text"
                : "border-border bg-surface-1 text-text-secondary hover:border-border-strong hover:text-text",
            )}
          >
            {active === "all" ? <Check aria-hidden="true" className="size-3.5" /> : null}
            All
          </button>
          {presentCategories.map((category) => {
            const isActive = active === category.slug;
            return (
              <button
                key={category.slug}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActive(category.slug)}
                className={cn(
                  "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-pill border px-4 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.08em] uppercase transition-colors duration-[var(--dur-fast)]",
                  isActive
                    ? "border-accent-line bg-accent-soft text-accent-text"
                    : "border-border bg-surface-1 text-text-secondary hover:border-border-strong hover:text-text",
                )}
              >
                {isActive ? <Check aria-hidden="true" className="size-3.5" /> : null}
                {category.name}
              </button>
            );
          })}
        </div>

        <p
          aria-live="polite"
          className="shrink-0 font-mono text-[0.6875rem] leading-none tracking-[0.08em] text-text-muted uppercase"
        >
          {active === "all"
            ? `Showing all ${projects.length}`
            : `${filtered.length} of ${projects.length} · ${activeName ?? active}`}
        </p>
      </div>

      {filtered.length > 0 ? (
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-12 md:gap-6">
          {filtered.map((project, index) => {
            const slot = slotFor(index, filtered.length);
            return (
              <ProjectCard
                key={project.id}
                project={project}
                categoryName={project.categoryName}
                index={projects.findIndex((item) => item.id === project.id) + 1}
                variant={slot.variant}
                className={cn(slot.md, slot.xl)}
                sizes="(min-width: 1280px) 58vw, (min-width: 768px) 92vw, 100vw"
              />
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={X}
          title="No projects in this filter"
          description="Nothing in the featured set matches this category right now."
          action={
            <Button variant="secondary" size="md" onClick={() => setActive("all")}>
              Clear filter
            </Button>
          }
          className="mt-6"
        />
      )}
    </div>
  );
}
