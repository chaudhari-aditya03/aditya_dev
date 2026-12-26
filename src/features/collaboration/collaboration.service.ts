import "server-only";
import type { QueryFilter, Types } from "mongoose";
import { CACHE_TAGS, invalidateContent } from "@/lib/cache";
import { connectDB } from "@/lib/db/mongodb";
import { AppError } from "@/lib/errors";
import { toIsoDate } from "@/lib/serialization";
import {
  CollaborationOpportunityModel,
  type CollaborationOpportunity,
} from "@/models/collaboration-opportunity";
import {
  CollaborationRequestModel,
  type CollaborationRequest,
} from "@/models/collaboration-request";
import type { SlugResolution } from "@/types/common";
import { toStringArray } from "@/features/shared/mappers";
import {
  assertSlugAvailable,
  ensureObjectId,
  isDuplicateKeyError,
  notFoundError,
  resolvePublishedAt,
} from "@/features/shared/service";
import { withUniqueReference } from "@/features/shared/submissions";
import { assertCategoryExists } from "@/features/taxonomy/taxonomy.service";
import {
  collaborationRequestInputSchema,
  collaborationRequestUpdateSchema,
  opportunityFilterSchema,
  opportunityInputSchema,
} from "./collaboration.schema";
import type {
  CollaborationOpportunityAdminDTO,
  CollaborationOpportunityDTO,
  CollaborationRequestAdminDTO,
  OpportunityListPage,
  OpportunityProgress,
  OpportunityStatus,
  RequestStatus,
} from "./collaboration.types";

interface OpportunityLean {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  summary: string;
  description?: string;
  categorySlug: string;
  progress: OpportunityProgress;
  skillsNeeded?: string[];
  links?: { label: string; url: string }[];
  status: OpportunityStatus;
  publishedAt?: Date | null;
  order?: number;
  isSample?: boolean;
  needsReview?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

function toOpportunityDTO(doc: OpportunityLean): CollaborationOpportunityDTO {
  return {
    id: doc._id.toString(),
    title: doc.title,
    slug: doc.slug,
    summary: doc.summary,
    description: doc.description ?? "",
    categorySlug: doc.categorySlug,
    progress: doc.progress,
    skillsNeeded: toStringArray(doc.skillsNeeded),
    links: (doc.links ?? []).map((link) => ({ label: link.label, url: link.url })),
    order: doc.order ?? 0,
    publishedAt: doc.publishedAt ? toIsoDate(doc.publishedAt) : null,
    isSample: doc.isSample === true,
  };
}

function toOpportunityAdminDTO(doc: OpportunityLean): CollaborationOpportunityAdminDTO {
  return {
    ...toOpportunityDTO(doc),
    status: doc.status,
    needsReview: doc.needsReview === true,
    createdAt: toIsoDate(doc.createdAt ?? new Date(0)),
    updatedAt: toIsoDate(doc.updatedAt ?? new Date(0)),
  };
}

export function assertOpportunityPublishable(input: { description: string }): void {
  if (input.description.trim().length < 40) {
    throw new AppError("Cannot publish opportunity — description must be at least 40 characters.", {
      code: "PUBLISH_NOT_READY",
      status: 400,
    });
  }
}

function invalidateOpportunityCaches(): void {
  invalidateContent([CACHE_TAGS.opportunities], ["/", "/collaborate"]);
}

export async function listPublishedOpportunities(
  rawFilters: Record<string, unknown> = {},
  options: { limit?: number } = {},
): Promise<OpportunityListPage> {
  await connectDB();
  const filters = opportunityFilterSchema.parse(rawFilters);
  const pageSize = options.limit ?? 12;
  const page = options.limit ? 1 : filters.page;
  const filter: QueryFilter<CollaborationOpportunity> = {
    status: "published",
  };
  if (filters.category !== "all") filter.categorySlug = filters.category;
  if (filters.progress !== "all") filter.progress = filters.progress;

  const [docs, total] = await Promise.all([
    CollaborationOpportunityModel.find(filter)
      .sort({ order: 1, publishedAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean() as unknown as Promise<OpportunityLean[]>,
    CollaborationOpportunityModel.countDocuments(filter),
  ]);

  return {
    items: docs.map(toOpportunityDTO),
    total,
    page,
    pageSize,
    totalPages: total === 0 ? 0 : Math.ceil(total / pageSize),
  };
}

export async function getPublishedOpportunityBySlug(
  slug: string,
): Promise<SlugResolution<CollaborationOpportunityDTO>> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return { status: "not_found" };
  await connectDB();

  const doc = (await CollaborationOpportunityModel.findOne({
    slug: normalized,
    status: "published",
  }).lean()) as unknown as OpportunityLean | null;
  return doc ? { status: "found", data: toOpportunityDTO(doc) } : { status: "not_found" };
}

export async function createOpportunity(raw: unknown): Promise<CollaborationOpportunityAdminDTO> {
  const input = opportunityInputSchema.parse(raw);
  await connectDB();
  await assertCategoryExists("collaboration", input.categorySlug);
  if (input.status === "published") assertOpportunityPublishable(input);
  await assertSlugAvailable(CollaborationOpportunityModel, input.slug);

  const now = new Date();
  try {
    const created = await CollaborationOpportunityModel.create({
      title: input.title,
      slug: input.slug,
      summary: input.summary,
      description: input.description,
      categorySlug: input.categorySlug,
      progress: input.progress,
      skillsNeeded: input.skillsNeeded,
      links: input.links,
      status: input.status,
      publishedAt: resolvePublishedAt(null, input.status, now),
      order: input.order,
      isSample: input.isSample,
      needsReview: input.needsReview,
    });
    invalidateOpportunityCaches();
    return toOpportunityAdminDTO(created as unknown as OpportunityLean);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError(`The slug "${input.slug}" is already in use.`, {
        code: "SLUG_TAKEN",
        status: 409,
      });
    }
    throw error;
  }
}

export async function updateOpportunity(
  id: string,
  raw: unknown,
): Promise<CollaborationOpportunityAdminDTO> {
  const objectId = ensureObjectId(id);
  const input = opportunityInputSchema.parse(raw);
  await connectDB();

  const existing = (await CollaborationOpportunityModel.findById(
    objectId,
  ).lean()) as unknown as OpportunityLean | null;
  if (!existing) throw notFoundError("Collaboration opportunity");
  await assertCategoryExists("collaboration", input.categorySlug);
  if (input.status === "published") assertOpportunityPublishable(input);
  if (input.slug !== existing.slug) {
    await assertSlugAvailable(CollaborationOpportunityModel, input.slug, objectId);
  }

  const now = new Date();
  try {
    const updated = (await CollaborationOpportunityModel.findByIdAndUpdate(
      objectId,
      {
        $set: {
          title: input.title,
          slug: input.slug,
          summary: input.summary,
          description: input.description,
          categorySlug: input.categorySlug,
          progress: input.progress,
          skillsNeeded: input.skillsNeeded,
          links: input.links,
          status: input.status,
          publishedAt: resolvePublishedAt(existing.publishedAt, input.status, now),
          order: input.order,
          isSample: input.isSample,
          needsReview: input.needsReview,
        },
      },
      { returnDocument: "after", runValidators: true },
    ).lean()) as unknown as OpportunityLean | null;
    if (!updated) throw notFoundError("Collaboration opportunity");
    invalidateOpportunityCaches();
    return toOpportunityAdminDTO(updated);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AppError(`The slug "${input.slug}" is already in use.`, {
        code: "SLUG_TAKEN",
        status: 409,
      });
    }
    throw error;
  }
}

export async function deleteOpportunity(id: string): Promise<{ id: string }> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const deleted = await CollaborationOpportunityModel.findByIdAndDelete(objectId).lean();
  if (!deleted) throw notFoundError("Collaboration opportunity");
  invalidateOpportunityCaches();
  return { id: objectId.toString() };
}

export interface SubmissionMeta {
  ipHash: string | null;
  userAgent: string | null;
}

export interface CreatedRequestDTO {
  id: string;
  reference: string;
  createdAt: string;
}

/**
 * Public collaboration request submission. Reference is derived from a fresh
 * ObjectId with uniqueness retry, the collaboration type must be an existing
 * category, and the record starts in status `new` with no sample flag.
 */
export async function createCollaborationRequest(
  raw: unknown,
  meta: SubmissionMeta,
): Promise<CreatedRequestDTO> {
  const input = collaborationRequestInputSchema.parse(raw);
  await connectDB();
  await assertCategoryExists("collaboration", input.collaborationType);

  const created = await withUniqueReference("REQ", async ({ id, reference }) => {
    const doc = await CollaborationRequestModel.create({
      _id: id,
      reference,
      name: input.name,
      email: input.email,
      role: input.role,
      collaborationType: input.collaborationType,
      projectDescription: input.projectDescription,
      links: input.links,
      status: "new",
      adminNotes: null,
      ipHash: meta.ipHash,
      userAgent: meta.userAgent,
      notificationSentAt: null,
    });
    return doc;
  });

  return {
    id: created._id.toString(),
    reference: created.reference,
    createdAt: toIsoDate(created.createdAt),
  };
}

interface RequestLean {
  _id: Types.ObjectId;
  reference: string;
  name: string;
  email: string;
  role: string;
  collaborationType: string;
  projectDescription: string;
  links?: string[];
  status: RequestStatus;
  adminNotes?: string | null;
  notificationSentAt?: Date | null;
  createdAt: Date;
  updatedAt?: Date;
}

function toRequestDTO(doc: RequestLean): CollaborationRequestAdminDTO {
  return {
    id: doc._id.toString(),
    reference: doc.reference,
    name: doc.name,
    email: doc.email,
    role: doc.role,
    collaborationType: doc.collaborationType,
    projectDescription: doc.projectDescription,
    links: toStringArray(doc.links),
    status: doc.status,
    adminNotes: doc.adminNotes ?? null,
    notificationSentAt: doc.notificationSentAt ? toIsoDate(doc.notificationSentAt) : null,
    createdAt: toIsoDate(doc.createdAt),
    updatedAt: toIsoDate(doc.updatedAt ?? doc.createdAt),
  };
}

export async function listCollaborationRequests(): Promise<CollaborationRequestAdminDTO[]> {
  await connectDB();
  const docs = (await CollaborationRequestModel.find()
    .select("+adminNotes")
    .sort({ createdAt: -1 })
    .lean()) as unknown as RequestLean[];
  return docs.map(toRequestDTO);
}

export async function updateCollaborationRequest(
  id: string,
  raw: unknown,
): Promise<CollaborationRequestAdminDTO> {
  const objectId = ensureObjectId(id);
  const input = collaborationRequestUpdateSchema.parse(raw);
  await connectDB();

  const set: Record<string, unknown> = { status: input.status };
  if (input.adminNotes !== undefined) set.adminNotes = input.adminNotes;

  const updated = (await CollaborationRequestModel.findByIdAndUpdate(
    objectId,
    { $set: set },
    { returnDocument: "after", runValidators: true },
  )
    .select("+adminNotes")
    .lean()) as unknown as RequestLean | null;
  if (!updated) throw notFoundError("Collaboration request");
  return toRequestDTO(updated);
}

export async function deleteCollaborationRequest(id: string): Promise<{ id: string }> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const deleted = await CollaborationRequestModel.findByIdAndDelete(objectId).lean();
  if (!deleted) throw notFoundError("Collaboration request");
  return { id: objectId.toString() };
}

export type { CollaborationRequest };

/** Stamp `notificationSentAt` after a successful owner email notification. */
export async function recordCollaborationNotificationSent(id: string): Promise<void> {
  const objectId = ensureObjectId(id);
  await connectDB();
  await CollaborationRequestModel.findByIdAndUpdate(objectId, {
    $set: { notificationSentAt: new Date() },
  });
}

/** Admin list: every opportunity regardless of status, manual order first. */
export async function listAdminOpportunities(): Promise<CollaborationOpportunityAdminDTO[]> {
  await connectDB();
  const docs = (await CollaborationOpportunityModel.find()
    .sort({ order: 1, updatedAt: -1 })
    .lean()) as unknown as OpportunityLean[];
  return docs.map(toOpportunityAdminDTO);
}

/** Admin-only lookup returning all statuses. */
export async function getAdminOpportunityById(
  id: string,
): Promise<CollaborationOpportunityAdminDTO | null> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const doc = (await CollaborationOpportunityModel.findById(
    objectId,
  ).lean()) as unknown as OpportunityLean | null;
  return doc ? toOpportunityAdminDTO(doc) : null;
}

/** Admin-only lookup for a single collaboration request. */
export async function getCollaborationRequestById(
  id: string,
): Promise<CollaborationRequestAdminDTO | null> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const doc = (await CollaborationRequestModel.findById(objectId)
    .select("+adminNotes")
    .lean()) as unknown as RequestLean | null;
  return doc ? toRequestDTO(doc) : null;
}
