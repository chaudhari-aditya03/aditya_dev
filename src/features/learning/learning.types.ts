import type { Paginated, SeoDTO } from "@/types/common";

export type LearningKind =
  "roadmap" | "tutorial" | "note" | "resource" | "tool" | "project-idea" | "interview";
export type LearningDifficulty = "beginner" | "intermediate" | "advanced";
export type LearningStatus = "draft" | "published" | "archived";

export interface RoadmapStepDTO {
  title: string;
  description: string;
  resourceSlugs?: string[];
}

export interface ExternalReferenceDTO {
  title: string;
  url: string;
}

export interface LearningResourceSummaryDTO {
  id: string;
  title: string;
  slug: string;
  kind: LearningKind;
  categorySlug: string;
  difficulty: LearningDifficulty;
  summary: string;
  tags: string[];
  estimatedReadMinutes: number;
  wordCount: number;
  featured: boolean;
  publishedAt: string | null;
  isSample: boolean;
  noIndex: boolean;
}

export interface LearningResourceDetailDTO extends LearningResourceSummaryDTO {
  content: string;
  roadmapSteps: RoadmapStepDTO[];
  externalReferences: ExternalReferenceDTO[];
  seo: SeoDTO;
  createdAt: string;
  updatedAt: string;
}

export interface LearningResourceAdminDTO extends LearningResourceDetailDTO {
  status: LearningStatus;
  needsReview: boolean;
}

export type LearningResourceListPage = Paginated<LearningResourceSummaryDTO>;
