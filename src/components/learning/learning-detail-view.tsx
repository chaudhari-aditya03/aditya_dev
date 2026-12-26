import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
  Clock3,
  Layers,
  Map,
} from "lucide-react";
import { categoryLabel, DIFFICULTY_LABELS, LEARNING_KIND_LABELS } from "@/config/labels";
import type {
  LearningResourceDetailDTO,
  LearningResourceSummaryDTO,
} from "@/features/learning/learning.types";
import { formatLongDate } from "@/lib/format";
import { extractToc } from "@/lib/markdown";
import { externalLinkAttributes, isSafePublicUrl } from "@/lib/url";
import { MarkdownRenderer } from "@/components/markdown/markdown-renderer";
import { AccentText } from "@/components/shared/accent-text";
import { TableOfContents } from "@/components/shared/table-of-contents";
import { LearningCard } from "@/components/learning/learning-card";
import { Badge, DifficultyBadge, TechTag } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EditorialPanel, Panel } from "@/components/ui/panel";
import { Notice } from "@/components/ui/notice";

export type RelatedResource = LearningResourceSummaryDTO & { categoryName: string };

export interface LearningDetailViewProps {
  resource: LearningResourceDetailDTO;
  categoryName: string;
  categories: ReadonlyArray<{ slug: string; name: string }>;
  related: RelatedResource[];
}

function FactRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border py-3 first:pt-0 last:border-b-0 last:pb-0">
      <dt className="shrink-0 font-mono text-[0.625rem] leading-relaxed tracking-[0.1em] text-text-muted uppercase">
        {label}
      </dt>
      <dd className="min-w-0 text-right text-sm leading-relaxed text-text">{children}</dd>
    </div>
  );
}

function httpUrl(value: string): string | null {
  return isSafePublicUrl(value) && /^https?:\/\//i.test(value.trim()) ? value.trim() : null;
}

/** Shared presentational learning-resource view (detail page + future previews). */
export function LearningDetailView({
  resource,
  categoryName,
  categories,
  related,
}: LearningDetailViewProps) {
  const toc = extractToc(resource.content);
  const isRoadmap = resource.kind === "roadmap";
  const publishedLabel = formatLongDate(resource.publishedAt);
  const updatedLabel = formatLongDate(resource.updatedAt);
  const references = resource.externalReferences
    .map((reference) => ({ title: reference.title, url: httpUrl(reference.url) }))
    .filter((reference): reference is { title: string; url: string } => reference.url !== null);

  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      <article>
        <header className="container-page section-pad-dense pb-10 md:pb-14">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-2 font-mono text-[0.6875rem] leading-none tracking-[0.08em] text-text-muted uppercase">
              <li>
                <Link
                  href="/"
                  className="rounded-xs transition-colors hover:text-text focus-visible:text-text"
                >
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link
                  href="/learning"
                  className="rounded-xs transition-colors hover:text-text focus-visible:text-text"
                >
                  Learning
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="min-w-0 truncate text-text-secondary">
                {resource.title}
              </li>
            </ol>
          </nav>

          <div className="mt-8 max-w-4xl">
            <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
              <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
              05 / Learning
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-1.5">
              <Badge variant={isRoadmap ? "accent" : "outline"}>
                {isRoadmap ? <Map aria-hidden="true" className="size-3" /> : null}
                {LEARNING_KIND_LABELS[resource.kind]}
              </Badge>
              <DifficultyBadge level={resource.difficulty} />
              <Badge variant="outline">{categoryName}</Badge>
              {resource.isSample ? <Badge variant="sample">Sample</Badge> : null}
            </div>

            <h1 className="type-display-sans-1 mt-5 max-w-[24ch] text-balance text-text">
              {resource.title}
            </h1>
            <p className="mt-5 max-w-[62ch] text-body-lg leading-relaxed text-text-secondary">
              {resource.summary}
            </p>

            <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[0.6875rem] leading-none tracking-[0.08em] text-text-muted uppercase">
              <span className="inline-flex items-center gap-1.5">
                <Clock3 aria-hidden="true" className="size-3.5" />
                {resource.estimatedReadMinutes} min read
              </span>
              <span>{DIFFICULTY_LABELS[resource.difficulty]} level</span>
              {publishedLabel ? <span>Published {publishedLabel}</span> : null}
            </p>

            {resource.isSample ? (
              <Notice tone="warning" title="Sample study note" className="mt-6 max-w-3xl">
                This resource is illustrative placeholder content pending owner review. Treat the
                outline, steps, and references as a draft to verify before relying on them.
              </Notice>
            ) : null}
          </div>
        </header>

        <div className="hairline-top">
          <div className="container-page py-12 md:py-16">
            <div className="grid min-w-0 gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="min-w-0 lg:col-span-3">
                <TableOfContents entries={toc} />
              </div>

              <div className="min-w-0 space-y-16 lg:col-span-6">
                <section aria-label="Resource content">
                  <MarkdownRenderer content={resource.content} />
                </section>

                {resource.roadmapSteps.length > 0 ? (
                  <section aria-labelledby="roadmap-title">
                    <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
                      <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
                      Roadmap steps
                    </p>
                    <h2
                      id="roadmap-title"
                      className="type-display-sans-2 mt-3 text-balance text-text"
                    >
                      <AccentText text="The route, *step by step*." />
                    </h2>
                    <ol className="mt-6 space-y-4">
                      {resource.roadmapSteps.map((step, index) => (
                        <li key={step.title}>
                          <Panel padding="md" className="flex min-w-0 gap-4">
                            <span
                              aria-hidden="true"
                              className="flex size-8 shrink-0 items-center justify-center rounded-xs border border-border bg-surface-2 font-mono text-[0.625rem] tracking-[0.08em] text-accent-text"
                            >
                              {String(index + 1).padStart(2, "0")}
                            </span>
                            <div className="min-w-0">
                              <h3 className="font-sans text-lg leading-snug font-semibold tracking-[-0.01em] text-text">
                                {step.title}
                              </h3>
                              <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                                {step.description}
                              </p>
                              {step.resourceSlugs && step.resourceSlugs.length > 0 ? (
                                <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-sm">
                                  {step.resourceSlugs.map((slug) => (
                                    <Link
                                      key={slug}
                                      href={`/learning/${slug}`}
                                      className="inline-flex items-center gap-1 font-medium text-accent-text underline decoration-accent-line underline-offset-4 hover:decoration-accent"
                                    >
                                      {categoryLabel(categories, slug)}
                                      <ArrowRight aria-hidden="true" className="size-3" />
                                    </Link>
                                  ))}
                                </p>
                              ) : null}
                            </div>
                          </Panel>
                        </li>
                      ))}
                    </ol>
                  </section>
                ) : null}

                {references.length > 0 ? (
                  <section aria-labelledby="references-title">
                    <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
                      <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
                      References
                    </p>
                    <h2
                      id="references-title"
                      className="type-display-sans-2 mt-3 text-balance text-text"
                    >
                      <AccentText text="Go *deeper*." />
                    </h2>
                    <ul className="mt-6 space-y-3">
                      {references.map((reference) => (
                        <li key={reference.url}>
                          <a
                            href={reference.url}
                            {...externalLinkAttributes(reference.url)}
                            className="group flex min-h-11 items-center justify-between gap-3 rounded-sm border border-border bg-surface-1 px-4 py-3 text-sm font-medium text-text transition-colors hover:border-accent-line hover:text-accent-text"
                          >
                            <span className="min-w-0 truncate">{reference.title}</span>
                            <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}
              </div>

              <aside className="min-w-0 lg:col-span-3" aria-label="Resource facts">
                <div className="space-y-5 lg:sticky lg:top-28">
                  <Panel padding="md" className="min-w-0">
                    <h2 className="flex items-center gap-2 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-text-muted uppercase">
                      <Layers aria-hidden="true" className="size-3.5 text-accent-text" />
                      Fact sheet
                    </h2>
                    <dl className="mt-4">
                      <FactRow label="Kind">{LEARNING_KIND_LABELS[resource.kind]}</FactRow>
                      <FactRow label="Category">{categoryName}</FactRow>
                      <FactRow label="Level">{DIFFICULTY_LABELS[resource.difficulty]}</FactRow>
                      <FactRow label="Reading time">{resource.estimatedReadMinutes} min</FactRow>
                      {publishedLabel ? (
                        <FactRow label="Published">{publishedLabel}</FactRow>
                      ) : null}
                      {updatedLabel ? <FactRow label="Updated">{updatedLabel}</FactRow> : null}
                    </dl>
                    {resource.tags.length > 0 ? (
                      <div className="mt-5 border-t border-border pt-4">
                        <h3 className="font-mono text-[0.625rem] leading-none tracking-[0.12em] text-text-muted uppercase">
                          Tags
                        </h3>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {resource.tags.map((tag) => (
                            <TechTag key={tag}>{tag}</TechTag>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </Panel>

                  <EditorialPanel signal padding="md" className="min-w-0">
                    <BookOpenCheck aria-hidden="true" className="size-5 text-accent-text" />
                    <h2 className="type-display-sans-2 mt-3 text-balance text-text">
                      <AccentText text="Keep the *streak*." />
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-text-secondary">
                      Browse the rest of the hub or head to the journal for field notes.
                    </p>
                    <div className="mt-5 flex flex-col gap-2">
                      <Link href="/learning" className={buttonStyles({ size: "md" })}>
                        <ArrowLeft aria-hidden="true" className="size-4" />
                        All resources
                      </Link>
                      <Link
                        href="/journal"
                        className={buttonStyles({ variant: "signal", size: "md" })}
                      >
                        Read the journal
                      </Link>
                    </div>
                  </EditorialPanel>
                </div>
              </aside>
            </div>
          </div>
        </div>

        {related.length > 0 ? (
          <section aria-labelledby="related-title" className="hairline-top">
            <div className="container-page section-pad-dense pb-12 md:pb-16">
              <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
                <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
                Related Resources
              </p>
              <h2 id="related-title" className="type-display-sans-2 mt-3 text-balance text-text">
                <AccentText text="Next on the *reading list*." />
              </h2>
              <div className="mt-8 grid min-w-0 grid-cols-1 gap-5 md:grid-cols-12 md:gap-6">
                {related.map((item) => (
                  <LearningCard
                    key={item.id}
                    resource={item}
                    categories={categories}
                    className="md:col-span-6 xl:col-span-4"
                  />
                ))}
              </div>
            </div>
          </section>
        ) : null}
      </article>
    </main>
  );
}
