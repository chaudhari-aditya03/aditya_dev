import "server-only";
import { connectDB } from "@/lib/db/mongodb";
import { toIsoDate } from "@/lib/serialization";
import { ActivityModel } from "@/models/activity";
import { AdminAuditLogModel } from "@/models/admin-audit-log";
import { ArticleModel } from "@/models/article";
import { CollaborationOpportunityModel } from "@/models/collaboration-opportunity";
import { CollaborationRequestModel } from "@/models/collaboration-request";
import { ContactMessageModel } from "@/models/contact-message";
import { ExperimentModel } from "@/models/experiment";
import { LearningResourceModel } from "@/models/learning-resource";
import { MediaAssetModel } from "@/models/media-asset";
import { ProjectModel } from "@/models/project";
import { getProfile } from "@/features/profile/profile.service";

export interface ContentCounts {
  total: number;
  published: number;
  draft: number;
  archived: number;
  needsReview: number;
  sample: number;
}

export interface RecentSubmission {
  kind: "request" | "message";
  id: string;
  reference: string;
  name: string;
  summary: string;
  status: string;
  createdAt: string;
}

export interface RecentAuditEntry {
  id: string;
  actorEmail: string;
  action: string;
  resource: string;
  summary: string;
  createdAt: string;
}

export interface HealthChecklistItem {
  label: string;
  state: "ok" | "attention" | "info";
  detail: string;
  href: string;
}

export interface AdminOverview {
  projects: ContentCounts;
  articles: ContentCounts;
  learning: ContentCounts;
  experiments: ContentCounts;
  activities: ContentCounts;
  opportunities: ContentCounts;
  newRequests: number;
  newMessages: number;
  mediaAssets: number;
  mediaMissingAlt: number;
  recentSubmissions: RecentSubmission[];
  recentAudit: RecentAuditEntry[];
  checklist: HealthChecklistItem[];
}

interface CountableModel {
  countDocuments(filter: Record<string, unknown>): Promise<number>;
}

async function contentCounts(model: CountableModel): Promise<ContentCounts> {
  const [total, published, draft, archived, needsReview, sample] = await Promise.all([
    model.countDocuments({}),
    model.countDocuments({ status: "published" }),
    model.countDocuments({ status: "draft" }),
    model.countDocuments({ status: "archived" }),
    model.countDocuments({ needsReview: true }),
    model.countDocuments({ isSample: true }),
  ]);
  return { total, published, draft, archived, needsReview, sample };
}

/** Aggregate counts, inbox, and content-health signals for the admin overview. */
export async function getAdminOverview(): Promise<AdminOverview> {
  await connectDB();

  const [
    projects,
    articles,
    learning,
    experiments,
    activities,
    opportunities,
    newRequests,
    newMessages,
    mediaAssets,
    recentRequests,
    recentMessages,
    recentAudit,
    profile,
  ] = await Promise.all([
    contentCounts(ProjectModel as unknown as CountableModel),
    contentCounts(ArticleModel as unknown as CountableModel),
    contentCounts(LearningResourceModel as unknown as CountableModel),
    contentCounts(ExperimentModel as unknown as CountableModel),
    contentCounts(ActivityModel as unknown as CountableModel),
    contentCounts(CollaborationOpportunityModel as unknown as CountableModel),
    CollaborationRequestModel.countDocuments({ status: "new" }),
    ContactMessageModel.countDocuments({ status: "new" }),
    MediaAssetModel.countDocuments({}),
    CollaborationRequestModel.find().sort({ createdAt: -1 }).limit(5).lean(),
    ContactMessageModel.find().sort({ createdAt: -1 }).limit(5).lean(),
    AdminAuditLogModel.find().sort({ createdAt: -1 }).limit(8).lean(),
    getProfile(),
  ]);

  const mediaMissingAlt = await MediaAssetModel.countDocuments({
    $or: [{ alt: null }, { alt: "" }],
  });

  const recentSubmissions: RecentSubmission[] = [
    ...(
      recentRequests as unknown as Array<{
        _id: { toString(): string };
        reference: string;
        name: string;
        collaborationType: string;
        status: string;
        createdAt: Date;
      }>
    ).map((doc) => ({
      kind: "request" as const,
      id: doc._id.toString(),
      reference: doc.reference,
      name: doc.name,
      summary: doc.collaborationType,
      status: doc.status,
      createdAt: toIsoDate(doc.createdAt),
    })),
    ...(
      recentMessages as unknown as Array<{
        _id: { toString(): string };
        reference: string;
        name: string;
        subject: string;
        status: string;
        createdAt: Date;
      }>
    ).map((doc) => ({
      kind: "message" as const,
      id: doc._id.toString(),
      reference: doc.reference,
      name: doc.name,
      summary: doc.subject,
      status: doc.status,
      createdAt: toIsoDate(doc.createdAt),
    })),
  ]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 8);

  const totalNeedsReview =
    projects.needsReview +
    articles.needsReview +
    learning.needsReview +
    experiments.needsReview +
    activities.needsReview +
    opportunities.needsReview;

  const checklist: HealthChecklistItem[] = [
    {
      label: "Content awaiting review",
      state: totalNeedsReview > 0 ? "attention" : "ok",
      detail:
        totalNeedsReview > 0
          ? `${totalNeedsReview} item(s) are flagged needsReview.`
          : "Nothing is flagged needsReview.",
      href: "/admin/projects",
    },
    {
      label: "Unread inbox",
      state: newRequests + newMessages > 0 ? "attention" : "ok",
      detail: `${newRequests} new collaboration request(s), ${newMessages} new contact message(s).`,
      href: "/admin/requests",
    },
    {
      label: "Draft content",
      state:
        projects.draft + articles.draft + learning.draft + experiments.draft > 0 ? "info" : "ok",
      detail: `${projects.draft + articles.draft + learning.draft + experiments.draft} draft item(s) across the main collections.`,
      href: "/admin/projects",
    },
    {
      label: "Media without alt text",
      state: mediaMissingAlt > 0 ? "attention" : "ok",
      detail:
        mediaMissingAlt > 0
          ? `${mediaMissingAlt} uploaded image(s) have no alt text yet.`
          : "Every uploaded image has alt text.",
      href: "/admin/media",
    },
    {
      label: "Public email configured",
      state: profile?.publicEmail ? "ok" : "info",
      detail: profile?.publicEmail
        ? "A public email is shown on the contact page."
        : "No public email yet — the contact page runs on the form alone.",
      href: "/admin/profile",
    },
    {
      label: "Résumé uploaded",
      state: profile?.resume.url ? "ok" : "info",
      detail: profile?.resume.url
        ? "A résumé link is live on public pages."
        : "No résumé is configured yet (honest absent state is shown publicly).",
      href: "/admin/profile",
    },
  ];

  return {
    projects,
    articles,
    learning,
    experiments,
    activities,
    opportunities,
    newRequests,
    newMessages,
    mediaAssets,
    mediaMissingAlt,
    recentSubmissions,
    recentAudit: (
      recentAudit as unknown as Array<{
        _id: { toString(): string };
        actorEmail: string;
        action: string;
        resource: string;
        summary: string;
        createdAt: Date;
      }>
    ).map((doc) => ({
      id: doc._id.toString(),
      actorEmail: doc.actorEmail,
      action: doc.action,
      resource: doc.resource,
      summary: doc.summary,
      createdAt: toIsoDate(doc.createdAt),
    })),
    checklist,
  };
}
