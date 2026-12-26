import type { Paginated } from "@/types/common";

export type OpportunityProgress = "open" | "in-progress" | "completed";
export type OpportunityStatus = "draft" | "published" | "archived";
export type RequestStatus = "new" | "reviewing" | "accepted" | "declined" | "archived" | "spam";

export interface OpportunityLinkDTO {
  label: string;
  url: string;
}

export interface CollaborationOpportunityDTO {
  id: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  categorySlug: string;
  progress: OpportunityProgress;
  skillsNeeded: string[];
  links: OpportunityLinkDTO[];
  order: number;
  publishedAt: string | null;
  isSample: boolean;
}

export interface CollaborationOpportunityAdminDTO extends CollaborationOpportunityDTO {
  status: OpportunityStatus;
  needsReview: boolean;
  createdAt: string;
  updatedAt: string;
}

export type OpportunityListPage = Paginated<CollaborationOpportunityDTO>;

export interface CollaborationRequestSummaryDTO {
  id: string;
  reference: string;
  name: string;
  email: string;
  role: string;
  collaborationType: string;
  projectDescription: string;
  links: string[];
  status: RequestStatus;
  createdAt: string;
}

export interface CollaborationRequestAdminDTO extends CollaborationRequestSummaryDTO {
  adminNotes: string | null;
  notificationSentAt: string | null;
  updatedAt: string;
}
