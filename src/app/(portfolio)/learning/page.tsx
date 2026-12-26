import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Map } from "lucide-react";
import { categoryLabel, DIFFICULTY_LABELS } from "@/config/labels";
import { getVisibleCategories } from "@/features/taxonomy/taxonomy.queries";
import { getPublishedLearningResources } from "@/features/learning/learning.queries";
import { learningFilterSchema } from "@/features/learning/learning.schema";
import { normalizeExplorerFilters } from "@/features/learning/learning-url";
import { LearningExplorer } from "@/components/learning/learning-explorer";
import { SectionHeading } from "@/components/shared/section-heading";
import { DifficultyBadge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EditorialPanel } from "@/components/ui/panel";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Learning Hub — Roadmaps, notes, and references",
  description:
    "Roadmaps, tutorials, notes, and references by Aditya Bapusaheb Chaudhari. Filter the learning hub by category, kind, and difficulty.",
  path: "/learning",
});

// URL-driven results render at request time (no streamed Suspense segment),
// so the full hub is present in the initial HTML for no-JS visitors.
export const instant = false;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function LearningPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const parsed = learningFilterSchema.parse(raw);
  const categories = await getVisibleCategories("learning");

  const filters = normalizeExplorerFilters(parsed, {
    categories: categories.map((category) => category.slug),
  });

  const result = await getPublishedLearningResources(filters);

  // Featured roadmap band only on the unfiltered hub view.
  const isUnfiltered =
    !filters.q &&
    filters.category === "all" &&
    filters.kind === "all" &&
    filters.difficulty === "all" &&
    filters.page === 1;
  const featuredRoadmap = isUnfiltered
    ? result.items.find((item) => item.kind === "roadmap" && item.featured)
    : undefined;

  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      <section className="container-page section-pad-dense pb-8 md:pb-12">
        <SectionHeading
          as="h1"
          index="05"
          label="Learning Hub"
          title="Notes for *the long build*."
          description="Roadmaps, tutorials, and study notes from the desk — searchable by topic, kind, and level. Sample resources are labelled and pending owner review."
        />

        {featuredRoadmap ? (
          <EditorialPanel signal className="mt-10 min-w-0">
            <div className="grid min-w-0 gap-6 md:grid-cols-12 md:items-end">
              <div className="min-w-0 md:col-span-8">
                <p className="flex items-center gap-2 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-accent-text uppercase">
                  <Map aria-hidden="true" className="size-3.5" />
                  Featured roadmap · {categoryLabel(categories, featuredRoadmap.categorySlug)}
                </p>
                <h2 className="type-display-sans-1 mt-4 max-w-[22ch] text-balance text-text">
                  <Link
                    href={`/learning/${featuredRoadmap.slug}`}
                    className="rounded-xs outline-none focus-visible:underline focus-visible:decoration-accent focus-visible:underline-offset-[6px]"
                  >
                    {featuredRoadmap.title}
                  </Link>
                </h2>
                <p className="mt-4 max-w-[58ch] text-sm leading-relaxed text-text-secondary">
                  {featuredRoadmap.summary}
                </p>
              </div>
              <div className="min-w-0 md:col-span-4">
                <div className="flex flex-wrap items-center gap-1.5 md:justify-end">
                  <DifficultyBadge level={featuredRoadmap.difficulty} />
                  <span className="font-mono text-[0.625rem] tracking-[0.08em] text-text-muted uppercase">
                    {DIFFICULTY_LABELS[featuredRoadmap.difficulty]} ·{" "}
                    {featuredRoadmap.estimatedReadMinutes} min
                  </span>
                </div>
                <div className="mt-4 md:text-right">
                  <Link
                    href={`/learning/${featuredRoadmap.slug}`}
                    className={buttonStyles({ size: "md" })}
                  >
                    Open the roadmap
                    <ArrowUpRight aria-hidden="true" className="size-4" />
                  </Link>
                </div>
              </div>
            </div>
          </EditorialPanel>
        ) : null}
      </section>

      <section aria-label="Learning resources" className="container-page pb-20 md:pb-28">
        <LearningExplorer
          filters={filters}
          resources={result.items}
          total={result.total}
          page={result.page}
          pageSize={result.pageSize}
          totalPages={result.totalPages}
          categories={categories.map((category) => ({ slug: category.slug, name: category.name }))}
        />
      </section>
    </main>
  );
}
