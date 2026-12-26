import type { Paginated } from "@/types/common";

export type ActivityStatus = "draft" | "published" | "archived";
export type ActivitySource = "manual" | "github" | "seed";

export interface ActivityLinkDTO {
  label: string;
  href: string;
}

export interface ActivityDTO {
  id: string;
  title: string;
  description: string | null;
  categorySlug: string;
  occurredAt: string;
  link: ActivityLinkDTO | null;
  publishedAt: string | null;
  isSample: boolean;
}

export interface ActivityAdminDTO extends ActivityDTO {
  status: ActivityStatus;
  source: ActivitySource;
  sourceRef: string | null;
  needsReview: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ActivityListPage = Paginated<ActivityDTO>;
