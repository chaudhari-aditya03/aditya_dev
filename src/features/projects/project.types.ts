import type { GalleryImageDTO, ImageRefDTO, Paginated, SeoDTO } from "@/types/common";

/** Plain unions mirroring model enums so client code can import types safely. */
export type ProjectStage = "concept" | "in-progress" | "completed" | "maintained" | "paused";
export type ProjectStatus = "draft" | "published" | "archived";

export interface ProjectArchitectureDecisionDTO {
  title: string;
  body: string;
}

export interface ProjectArchitectureDTO {
  summary: string | null;
  diagram: ImageRefDTO | null;
  decisions: ProjectArchitectureDecisionDTO[];
}

export interface ProjectFeatureDTO {
  title: string;
  description: string;
}

export interface ProjectChallengeDTO {
  title: string;
  description: string;
  resolution: string | null;
}

export interface ProjectLinksDTO {
  github: string | null;
  live: string | null;
  repoNote: string | null;
  liveNote: string | null;
}

export interface ProjectSummaryDTO {
  id: string;
  title: string;
  slug: string;
  summary: string;
  categorySlug: string;
  tags: string[];
  techStack: string[];
  thumbnail: ImageRefDTO | null;
  stage: ProjectStage;
  stageNote: string | null;
  role: string | null;
  year: string | null;
  featured: boolean;
  publishedAt: string | null;
  isSample: boolean;
  noIndex: boolean;
}

export interface ProjectDetailDTO extends ProjectSummaryDTO {
  overview: string;
  problem: string | null;
  solution: string | null;
  architecture: ProjectArchitectureDTO;
  gallery: GalleryImageDTO[];
  features: ProjectFeatureDTO[];
  challenges: ProjectChallengeDTO[];
  links: ProjectLinksDTO;
  sanitizedNotice: string | null;
  seo: SeoDTO;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectAdminDTO extends ProjectDetailDTO {
  status: ProjectStatus;
  order: number;
  needsReview: boolean;
}

export type ProjectListPage = Paginated<ProjectSummaryDTO>;
