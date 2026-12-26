import type { ImageRefDTO, Paginated, SeoDTO } from "@/types/common";

export type ExperimentStatus = "draft" | "published" | "archived";

export interface ExperimentSummaryDTO {
  id: string;
  title: string;
  slug: string;
  summary: string;
  categorySlug: string;
  tags: string[];
  techStack: string[];
  thumbnail: ImageRefDTO | null;
  demoKey: string | null;
  featured: boolean;
  order: number;
  publishedAt: string | null;
  isSample: boolean;
  noIndex: boolean;
}

export interface ExperimentDetailDTO extends ExperimentSummaryDTO {
  description: string;
  externalDemoUrl: string | null;
  repoUrl: string | null;
  seo: SeoDTO;
  createdAt: string;
  updatedAt: string;
}

export interface ExperimentAdminDTO extends ExperimentDetailDTO {
  status: ExperimentStatus;
  needsReview: boolean;
}

export type ExperimentListPage = Paginated<ExperimentSummaryDTO>;
