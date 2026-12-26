import type { ImageRefDTO, Paginated, SeoDTO } from "@/types/common";

export type ArticleStatus = "draft" | "published" | "archived";

export interface ArticleSummaryDTO {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  categorySlug: string;
  tags: string[];
  coverImage: ImageRefDTO | null;
  readingTimeMinutes: number;
  wordCount: number;
  featured: boolean;
  publishedAt: string | null;
  isSample: boolean;
  noIndex: boolean;
}

export interface ArticleDetailDTO extends ArticleSummaryDTO {
  content: string;
  seo: SeoDTO;
  createdAt: string;
  updatedAt: string;
}

export interface ArticleAdminDTO extends ArticleDetailDTO {
  status: ArticleStatus;
  needsReview: boolean;
}

export type ArticleListPage = Paginated<ArticleSummaryDTO>;
