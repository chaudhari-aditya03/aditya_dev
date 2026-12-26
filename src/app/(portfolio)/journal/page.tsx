import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Clock3 } from "lucide-react";
import { categoryLabel } from "@/config/labels";
import { getVisibleCategories } from "@/features/taxonomy/taxonomy.queries";
import { getPublishedArticles, getPublishedArticleTags } from "@/features/articles/article.queries";
import { articleFilterSchema } from "@/features/articles/article.schema";
import { normalizeJournalFilters } from "@/features/articles/article-url";
import { JournalExplorer } from "@/components/journal/journal-explorer";
import { SmartImage } from "@/components/shared/smart-image";
import { SectionHeading } from "@/components/shared/section-heading";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EditorialPanel } from "@/components/ui/panel";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Journal — Field notes from building in public",
  description:
    "Editorial field notes by Aditya Bapusaheb Chaudhari on APIs, workflows, and learning in public. Search the journal by topic and tag.",
  path: "/journal",
});

// URL-driven results render at request time so the full index is in the
// initial HTML for no-JS visitors.
export const instant = false;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function JournalPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const parsed = articleFilterSchema.parse(raw);
  const [categories, tagOptions] = await Promise.all([
    getVisibleCategories("article"),
    getPublishedArticleTags(),
  ]);

  const filters = normalizeJournalFilters(parsed, {
    categories: categories.map((category) => category.slug),
    tags: tagOptions,
  });

  const result = await getPublishedArticles(filters);

  const isUnfiltered =
    !filters.q && filters.category === "all" && filters.tag === "all" && filters.page === 1;
  const featuredArticle = isUnfiltered ? result.items.find((item) => item.featured) : undefined;

  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      <section className="container-page section-pad-dense pb-8 md:pb-12">
        <SectionHeading
          as="h1"
          index="06"
          label="Journal"
          title="Field notes from *building in public*."
          description="Essays and working notes on APIs, workflows, and the craft — written to be useful, labelled when they are samples."
        />

        {featuredArticle ? (
          <EditorialPanel signal className="mt-10 min-w-0">
            <div className="grid min-w-0 items-center gap-6 md:grid-cols-12">
              <div className="relative min-w-0 md:col-span-5">
                <SmartImage
                  image={featuredArticle.coverImage}
                  fallbackAlt={`${featuredArticle.title} — cover visual`}
                  aspectClassName="aspect-[16/10]"
                  sizes="(min-width: 768px) 40vw, 92vw"
                />
                {featuredArticle.coverImage?.isPlaceholder ? (
                  <Badge
                    variant="placeholder"
                    className="absolute top-3 right-3 z-10 h-6 bg-bg/85 backdrop-blur-sm"
                  >
                    Placeholder mockup
                  </Badge>
                ) : null}
              </div>
              <div className="min-w-0 md:col-span-7">
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-accent-text uppercase">
                  Featured entry · {categoryLabel(categories, featuredArticle.categorySlug)}
                  {featuredArticle.isSample ? (
                    <Badge variant="sample" className="h-5">
                      Sample
                    </Badge>
                  ) : null}
                </p>
                <h2 className="type-display-sans-1 mt-4 max-w-[24ch] text-balance text-text">
                  <Link
                    href={`/journal/${featuredArticle.slug}`}
                    className="rounded-xs outline-none focus-visible:underline focus-visible:decoration-accent focus-visible:underline-offset-[6px]"
                  >
                    {featuredArticle.title}
                  </Link>
                </h2>
                <p className="mt-4 max-w-[58ch] text-sm leading-relaxed text-text-secondary">
                  {featuredArticle.excerpt}
                </p>
                <p className="mt-4 inline-flex items-center gap-1.5 font-mono text-[0.625rem] tracking-[0.08em] text-text-muted uppercase">
                  <Clock3 aria-hidden="true" className="size-3.5" />
                  {featuredArticle.readingTimeMinutes} min read
                </p>
                <div className="mt-5">
                  <Link
                    href={`/journal/${featuredArticle.slug}`}
                    className={buttonStyles({ size: "md" })}
                  >
                    Read the entry
                    <ArrowUpRight aria-hidden="true" className="size-4" />
                  </Link>
                </div>
              </div>
            </div>
          </EditorialPanel>
        ) : null}
      </section>

      <section aria-label="Journal articles" className="container-page pb-20 md:pb-28">
        <JournalExplorer
          filters={filters}
          articles={result.items}
          total={result.total}
          page={result.page}
          pageSize={result.pageSize}
          totalPages={result.totalPages}
          categories={categories.map((category) => ({ slug: category.slug, name: category.name }))}
          tagOptions={tagOptions}
        />
      </section>
    </main>
  );
}
