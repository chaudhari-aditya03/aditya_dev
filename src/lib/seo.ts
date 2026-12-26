import "server-only";
import type { Metadata } from "next";
import { getServerEnv } from "@/lib/env.server";

/** Absolute canonical URL for a site-relative path, without a double slash. */
export function absoluteUrl(path = "/"): string {
  const base = getServerEnv().NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
  if (!path || path === "/") return `${base}/`;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export function isIndexingAllowed(): boolean {
  return getServerEnv().ALLOW_INDEXING;
}

export type RobotsDirective = NonNullable<Metadata["robots"]>;

/**
 * Robots policy for a public page: requires the global ALLOW_INDEXING flag and
 * a page-level non-sample, indexable decision.
 */
export function buildRobots(options: { noIndex?: boolean } = {}): RobotsDirective {
  const allowed = isIndexingAllowed() && options.noIndex !== true;
  return allowed ? { index: true, follow: true } : { index: false, follow: false };
}

export interface BuildPageMetadataInput {
  title: string;
  description: string;
  path: string;
  /** Absolute or site-relative image URL. */
  image?: string | null;
  /** Force noindex (sample content, previews, utility pages). */
  noIndex?: boolean;
  type?: "website" | "article";
  publishedTime?: string | null;
  modifiedTime?: string | null;
  authors?: string[];
  keywords?: string[];
  /** Use the raw title without the root template. */
  absoluteTitle?: boolean;
}

/** Shared page metadata builder: canonical, robots, Open Graph, and Twitter. */
export function buildPageMetadata(input: BuildPageMetadataInput): Metadata {
  const canonical = input.path.startsWith("/") ? input.path : `/${input.path}`;
  const image = input.image ? input.image : "/images/og/placeholder-og.webp";
  const images = [{ url: image, alt: input.title }];
  const robots = buildRobots({ noIndex: input.noIndex });

  return {
    title: input.absoluteTitle ? { absolute: input.title } : input.title,
    description: input.description,
    alternates: { canonical },
    robots,
    openGraph: {
      type: input.type ?? "website",
      locale: "en_US",
      siteName: "ADITYA.DEV",
      title: input.title,
      description: input.description,
      url: canonical,
      images,
      ...(input.type === "article"
        ? {
            publishedTime: input.publishedTime ?? undefined,
            modifiedTime: input.modifiedTime ?? undefined,
            authors: input.authors,
            tags: input.keywords,
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
      images: [image],
    },
    ...(input.keywords && input.keywords.length > 0 ? { keywords: input.keywords } : {}),
  };
}

/** Serialize JSON-LD safely for inline `<script>` embedding (escapes `<`). */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "ADITYA.DEV",
    url: absoluteUrl("/"),
  };
}

export function personJsonLd(input: {
  name: string;
  jobTitle?: string | null;
  url: string;
  sameAs?: string[];
  image?: string | null;
  /** Employer Organization — only emitted when the owner supplied it. */
  worksFor?: { name: string; url?: string | null } | null;
  /** AlumniOf organization — only emitted when an institution is on file. */
  alumniOf?: { name: string; url?: string | null } | null;
  knowsAbout?: string[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: input.name,
    ...(input.jobTitle ? { jobTitle: input.jobTitle } : {}),
    url: input.url,
    ...(input.sameAs && input.sameAs.length > 0 ? { sameAs: input.sameAs } : {}),
    ...(input.image ? { image: input.image } : {}),
    ...(input.worksFor?.name
      ? {
          worksFor: {
            "@type": "Organization",
            name: input.worksFor.name,
            ...(input.worksFor.url ? { url: input.worksFor.url } : {}),
          },
        }
      : {}),
    ...(input.alumniOf?.name
      ? {
          alumniOf: {
            "@type": "Organization",
            name: input.alumniOf.name,
            ...(input.alumniOf.url ? { url: input.alumniOf.url } : {}),
          },
        }
      : {}),
    ...(input.knowsAbout && input.knowsAbout.length > 0 ? { knowsAbout: input.knowsAbout } : {}),
  };
}

/** BreadcrumbList JSON-LD for detail pages (mirrors the visible breadcrumb UI). */
export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function projectJsonLd(input: {
  title: string;
  description: string;
  slug: string;
  image?: string | null;
  datePublished?: string | null;
  dateModified?: string | null;
  keywords?: string[];
  authorName?: string;
  links?: Array<string | null | undefined>;
}) {
  const url = absoluteUrl(`/projects/${input.slug}`);
  const sameAs = (input.links ?? []).filter((link): link is string => Boolean(link));
  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: input.title,
    headline: input.title,
    description: input.description,
    url,
    mainEntityOfPage: url,
    ...(input.image ? { image: absoluteUrl(input.image) } : {}),
    ...(input.datePublished ? { datePublished: input.datePublished } : {}),
    ...(input.dateModified ? { dateModified: input.dateModified } : {}),
    ...(input.keywords && input.keywords.length > 0 ? { keywords: input.keywords.join(", ") } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
    ...(input.authorName
      ? { author: { "@type": "Person", name: input.authorName, url: absoluteUrl("/about") } }
      : {}),
  };
}

export function articleJsonLd(input: {
  title: string;
  description: string;
  slug: string;
  image?: string | null;
  datePublished?: string | null;
  dateModified?: string | null;
  keywords?: string[];
  authorName: string;
  section?: string | null;
}) {
  const url = absoluteUrl(`/journal/${input.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: input.title,
    description: input.description,
    url,
    mainEntityOfPage: url,
    ...(input.image ? { image: absoluteUrl(input.image) } : {}),
    ...(input.datePublished ? { datePublished: input.datePublished } : {}),
    ...(input.dateModified ? { dateModified: input.dateModified } : {}),
    ...(input.keywords && input.keywords.length > 0 ? { keywords: input.keywords.join(", ") } : {}),
    ...(input.section ? { articleSection: input.section } : {}),
    author: {
      "@type": "Person",
      name: input.authorName,
      url: absoluteUrl("/about"),
    },
  };
}

export function courseJsonLd(input: {
  title: string;
  description: string;
  slug: string;
  datePublished?: string | null;
  dateModified?: string | null;
  keywords?: string[];
  authorName: string;
}) {
  const url = absoluteUrl(`/learning/${input.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: input.title,
    description: input.description,
    url,
    ...(input.datePublished ? { datePublished: input.datePublished } : {}),
    ...(input.dateModified ? { dateModified: input.dateModified } : {}),
    ...(input.keywords && input.keywords.length > 0 ? { keywords: input.keywords.join(", ") } : {}),
    author: {
      "@type": "Person",
      name: input.authorName,
      url: absoluteUrl("/about"),
    },
  };
}
