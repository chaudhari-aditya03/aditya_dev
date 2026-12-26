import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Clock3, Feather } from "lucide-react";
import type { ArticleDetailDTO, ArticleSummaryDTO } from "@/features/articles/article.types";
import { formatLongDate } from "@/lib/format";
import { extractToc } from "@/lib/markdown";
import { MarkdownRenderer } from "@/components/markdown/markdown-renderer";
import { AccentText } from "@/components/shared/accent-text";
import { ProfilePlate } from "@/components/shared/profile-plate";
import { SmartImage } from "@/components/shared/smart-image";
import { TableOfContents } from "@/components/shared/table-of-contents";
import { ArticleCard } from "@/components/journal/article-card";
import { ShareActions } from "@/components/journal/share-actions";
import { Badge, TechTag } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EditorialPanel, Panel } from "@/components/ui/panel";
import { Notice } from "@/components/ui/notice";

export type RelatedArticle = ArticleSummaryDTO & { categoryName: string };

export interface ArticleAuthor {
  name: string;
  role: string | null;
  avatarUrl: string | null;
}

export interface ArticleDetailViewProps {
  article: ArticleDetailDTO;
  categoryName: string;
  categories: ReadonlyArray<{ slug: string; name: string }>;
  author: ArticleAuthor;
  related: RelatedArticle[];
}

/** Shared presentational journal article view (editorial long-form layout). */
export function ArticleDetailView({
  article,
  categoryName,
  categories,
  author,
  related,
}: ArticleDetailViewProps) {
  const toc = extractToc(article.content);
  const publishedLabel = formatLongDate(article.publishedAt);
  const updatedLabel = formatLongDate(article.updatedAt);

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
                  href="/journal"
                  className="rounded-xs transition-colors hover:text-text focus-visible:text-text"
                >
                  Journal
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="min-w-0 truncate text-text-secondary">
                {article.title}
              </li>
            </ol>
          </nav>

          <div className="mt-8 max-w-4xl">
            <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
              <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
              06 / Journal
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-1.5">
              <Badge variant="outline">{categoryName}</Badge>
              {article.featured ? <Badge variant="accent">Featured</Badge> : null}
              {article.isSample ? <Badge variant="sample">Sample</Badge> : null}
              {article.coverImage?.isPlaceholder ? (
                <Badge variant="placeholder">Placeholder mockup</Badge>
              ) : null}
            </div>

            <h1 className="type-display-sans-1 mt-5 max-w-[26ch] text-balance text-text">
              {article.title}
            </h1>
            <p className="mt-5 max-w-[62ch] text-body-lg leading-relaxed text-text-secondary">
              {article.excerpt}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
              <div className="flex items-center gap-3">
                <ProfilePlate name={author.name} avatarUrl={author.avatarUrl} size="md" />
                <div className="min-w-0">
                  <p className="text-sm leading-snug font-semibold text-text">{author.name}</p>
                  {author.role ? (
                    <p className="text-xs leading-snug text-text-muted">{author.role}</p>
                  ) : null}
                </div>
              </div>
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[0.6875rem] leading-none tracking-[0.08em] text-text-muted uppercase">
                {publishedLabel ? <span>Published {publishedLabel}</span> : null}
                {updatedLabel && updatedLabel !== publishedLabel ? (
                  <span>Updated {updatedLabel}</span>
                ) : null}
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 aria-hidden="true" className="size-3.5" />
                  {article.readingTimeMinutes} min read
                </span>
              </p>
            </div>

            {article.isSample ? (
              <Notice tone="warning" title="Sample journal entry" className="mt-6 max-w-3xl">
                This entry is illustrative placeholder content pending owner review. Treat the
                opinions and details as drafts, not published positions.
              </Notice>
            ) : null}
          </div>

          <div className="relative mt-10 overflow-hidden rounded-md border border-border bg-surface-2">
            <SmartImage
              image={article.coverImage}
              fallbackAlt={`${article.title} — cover visual`}
              priority
              sizes="(min-width: 1280px) 80vw, 92vw"
              aspectClassName="aspect-[16/9] md:aspect-[21/9]"
            />
            {article.coverImage?.isPlaceholder ? (
              <Badge
                variant="placeholder"
                className="absolute top-3 right-3 z-10 h-6 bg-bg/85 backdrop-blur-sm"
              >
                Placeholder mockup
              </Badge>
            ) : null}
          </div>

          <div className="mt-6">
            <ShareActions title={article.title} path={`/journal/${article.slug}`} />
          </div>
        </header>

        <div className="hairline-top">
          <div className="container-page py-12 md:py-16">
            <div className="grid min-w-0 gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="min-w-0 lg:col-span-3">
                <TableOfContents entries={toc} />
              </div>

              <div className="min-w-0 lg:col-span-6">
                <section aria-label="Article content">
                  <MarkdownRenderer content={article.content} />
                </section>

                {article.tags.length > 0 ? (
                  <div className="mt-12 border-t border-border pt-6">
                    <h2 className="font-mono text-[0.625rem] leading-none tracking-[0.12em] text-text-muted uppercase">
                      Filed under
                    </h2>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {article.tags.map((tag) => (
                        <TechTag key={tag}>{tag}</TechTag>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>

              <aside className="min-w-0 lg:col-span-3" aria-label="About the author">
                <div className="lg:sticky lg:top-28">
                  <Panel padding="md" className="min-w-0">
                    <h2 className="flex items-center gap-2 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-text-muted uppercase">
                      <Feather aria-hidden="true" className="size-3.5 text-accent-text" />
                      Written by
                    </h2>
                    <div className="mt-4 flex items-center gap-3">
                      <ProfilePlate name={author.name} avatarUrl={author.avatarUrl} size="lg" />
                      <div className="min-w-0">
                        <p className="text-base leading-snug font-semibold text-text">
                          {author.name}
                        </p>
                        {author.role ? (
                          <p className="text-sm text-text-secondary">{author.role}</p>
                        ) : null}
                      </div>
                    </div>
                    <p className="mt-4 text-sm leading-relaxed text-text-secondary">
                      Field notes on building software in public — kept honest, edited in the open,
                      and labelled when they are samples.
                    </p>
                    <Link
                      href="/about"
                      className={buttonStyles({ variant: "signal", size: "md", className: "mt-4" })}
                    >
                      More about the author
                      <ArrowUpRight aria-hidden="true" className="size-4" />
                    </Link>
                  </Panel>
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
                Related Entries
              </p>
              <h2 id="related-title" className="type-display-sans-2 mt-3 text-balance text-text">
                <AccentText text="More from the *journal*." />
              </h2>
              <div className="mt-8 grid min-w-0 grid-cols-1 gap-5 md:grid-cols-12 md:gap-6">
                {related.map((item) => (
                  <ArticleCard
                    key={item.id}
                    article={item}
                    categories={categories}
                    className="md:col-span-6 xl:col-span-4"
                  />
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <section className="hairline-top">
          <div className="container-page py-12 md:py-16">
            <EditorialPanel signal className="min-w-0">
              <p className="font-mono text-[0.6875rem] leading-none tracking-[0.12em] text-text-muted uppercase">
                End of entry
              </p>
              <h2 className="type-display-sans-1 mt-4 text-balance text-text">
                <AccentText text="Back to the *journal*." />
              </h2>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/journal"
                  className={buttonStyles({ variant: "secondary", size: "md" })}
                >
                  <ArrowLeft aria-hidden="true" className="size-4" />
                  All entries
                </Link>
                <Link href="/learning" className={buttonStyles({ variant: "signal", size: "md" })}>
                  Browse the learning hub
                </Link>
              </div>
            </EditorialPanel>
          </div>
        </section>
      </article>
    </main>
  );
}
