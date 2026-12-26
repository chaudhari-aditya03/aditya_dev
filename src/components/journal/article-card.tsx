import Link from "next/link";
import { ArrowUpRight, Clock3 } from "lucide-react";
import { categoryLabel } from "@/config/labels";
import type { ArticleSummaryDTO } from "@/features/articles/article.types";
import { formatLongDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { SmartImage } from "@/components/shared/smart-image";
import { Badge, TechTag } from "@/components/ui/badge";

export interface ArticleCardProps {
  article: ArticleSummaryDTO;
  categories: ReadonlyArray<{ slug: string; name: string }>;
  className?: string;
}

/** Journal editorial card. */
export function ArticleCard({ article, categories, className }: ArticleCardProps) {
  const publishedLabel = formatLongDate(article.publishedAt);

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
          image={article.coverImage}
          fallbackAlt={`${article.title} — article cover`}
          aspectClassName="aspect-[16/9]"
          sizes="(min-width: 1024px) 30vw, (min-width: 768px) 46vw, 100vw"
        />
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-wrap items-start justify-between gap-2 p-2.5">
          <span className="inline-flex items-center gap-1.5">
            {article.isSample ? (
              <Badge variant="sample" className="h-6 bg-bg/85 backdrop-blur-sm">
                Sample
              </Badge>
            ) : null}
            {article.coverImage?.isPlaceholder ? (
              <Badge variant="placeholder" className="h-6 bg-bg/85 backdrop-blur-sm">
                Placeholder mockup
              </Badge>
            ) : null}
          </span>
          {article.featured ? (
            <Badge variant="accent" className="h-6 bg-bg/85 backdrop-blur-sm">
              Featured
            </Badge>
          ) : null}
        </div>
      </div>

      <div className="px-4 pt-4 pb-5">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[0.625rem] leading-none tracking-[0.08em] text-text-muted uppercase">
          <span>{categoryLabel(categories, article.categorySlug)}</span>
          {publishedLabel ? <span>{publishedLabel}</span> : null}
          <span className="inline-flex items-center gap-1">
            <Clock3 aria-hidden="true" className="size-3" />
            {article.readingTimeMinutes} min read
          </span>
        </p>

        <h3 className="mt-3 font-sans text-xl leading-snug font-bold tracking-[-0.02em] text-text">
          <Link
            href={`/journal/${article.slug}`}
            className="rounded-xs outline-none group-hover:underline group-hover:decoration-accent group-hover:underline-offset-[6px] after:absolute after:inset-0 after:z-20 after:content-[''] focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus-ring"
          >
            {article.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-text-secondary">
          {article.excerpt}
        </p>

        {article.tags.length > 0 ? (
          <div className="relative z-30 mt-4 flex flex-wrap gap-1.5">
            {article.tags.slice(0, 4).map((tag) => (
              <TechTag key={tag}>{tag}</TechTag>
            ))}
          </div>
        ) : null}

        <p className="mt-4 inline-flex items-center gap-1.5 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.08em] text-accent-text uppercase">
          Read article
          <ArrowUpRight
            aria-hidden="true"
            className="size-3.5 transition-transform duration-[var(--dur-fast)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none"
          />
        </p>
      </div>
    </article>
  );
}
