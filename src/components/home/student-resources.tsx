import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen } from "lucide-react";
import { categoryLabel } from "@/config/labels";
import type { LearningResourceSummaryDTO } from "@/features/learning/learning.types";
import type { CategoryDTO } from "@/features/taxonomy/taxonomy.service";
import { AccentText } from "@/components/shared/accent-text";
import { ResourceCard } from "@/components/shared/resource-card";
import { buttonStyles } from "@/components/ui/button";
import { EditorialPanel } from "@/components/ui/panel";
import { EmptyState } from "@/components/ui/empty-state";

export interface StudentResourcesProps {
  resources: LearningResourceSummaryDTO[];
  roadmaps: LearningResourceSummaryDTO[];
  categories: CategoryDTO[];
}

function pickResources(resources: LearningResourceSummaryDTO[]): LearningResourceSummaryDTO[] {
  const preferredKinds = new Set(["roadmap", "tutorial", "resource", "tool", "interview"]);
  const preferred = resources.filter((resource) => preferredKinds.has(resource.kind));
  const pool = preferred.length >= 4 ? preferred : resources;
  const featured = pool.filter((resource) => resource.featured);
  const rest = pool.filter((resource) => !resource.featured);
  return [...featured, ...rest].slice(0, 4);
}

/**
 * `06 / FOR BUILDERS` — editorial split for students and early-career
 * builders. Left: why the learning hub exists + primary CTA. Right: up to
 * four compact resource cards from published LearningResource records.
 */
export function StudentResources({ resources, roadmaps, categories }: StudentResourcesProps) {
  const picks = pickResources(resources);
  const hasRoadmaps = roadmaps.length > 0 || resources.some((item) => item.kind === "roadmap");

  return (
    <section
      id="resources"
      aria-labelledby="resources-title"
      className="container-page section-pad-quiet hairline-top"
    >
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-5">
          <EditorialPanel ticks signal className="h-full">
            <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
              <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
              06 / For builders
            </p>
            <h2
              id="resources-title"
              className="type-display-sans-1 mt-4 max-w-[16ch] text-balance text-text"
            >
              <AccentText text="Notes for students & *early-career builders*." />
            </h2>
            <p className="mt-5 max-w-[44ch] text-base leading-relaxed text-text-secondary">
              Learning in public works best when the notes are reusable. These roadmaps, guides, and
              study notes collect the paths and references I&apos;m using — organized so another
              builder can follow them.
            </p>

            <div className="mt-7 flex flex-col gap-3 min-[480px]:flex-row min-[480px]:flex-wrap min-[480px]:items-center">
              <Link
                href="/learning"
                className={buttonStyles({
                  size: "lg",
                  className: "w-full min-[480px]:w-auto",
                })}
              >
                Browse the learning hub
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 transition-transform duration-[var(--dur-fast)] group-hover/button:translate-x-[3px] motion-reduce:transform-none"
                />
              </Link>
              {hasRoadmaps ? (
                <Link
                  href="/learning?kind=roadmap"
                  className={buttonStyles({
                    variant: "secondary",
                    className: "min-h-11 w-full min-[480px]:w-auto",
                  })}
                >
                  Open roadmaps
                  <ArrowUpRight aria-hidden="true" className="size-4" />
                </Link>
              ) : null}
            </div>
          </EditorialPanel>
        </div>

        <div className="lg:col-span-7">
          {picks.length > 0 ? (
            <div
              className={
                picks.length >= 4
                  ? "grid h-full gap-4 sm:grid-cols-2"
                  : "flex h-full flex-col gap-4"
              }
            >
              {picks.map((resource) => (
                <ResourceCard
                  key={resource.id}
                  resource={resource}
                  categoryName={categoryLabel(categories, resource.categorySlug)}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={BookOpen}
              title="Study notes are being organized"
              description="Published roadmaps, guides, and resources will appear here as they are added. The learning hub is the place to follow along."
              action={
                <Link
                  href="/learning"
                  className={buttonStyles({ variant: "secondary", size: "md" })}
                >
                  Visit the learning hub
                </Link>
              }
              className="h-full min-h-72"
            />
          )}
        </div>
      </div>
    </section>
  );
}
