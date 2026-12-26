import "server-only";
import mongoose, { type QueryFilter, type Types } from "mongoose";
import { CACHE_TAGS, invalidateContent } from "@/lib/cache";
import { connectDB } from "@/lib/db/mongodb";
import { toIsoDate } from "@/lib/serialization";
import { ActivityModel, type Activity } from "@/models/activity";
import { assertCategoryExists } from "@/features/taxonomy/taxonomy.service";
import {
  conflictError,
  ensureObjectId,
  isDuplicateKeyError,
  notFoundError,
  resolvePublishedAt,
} from "@/features/shared/service";
import { activityFilterSchema, activityInputSchema } from "./activity.schema";
import type { ActivityAdminDTO, ActivityDTO, ActivityListPage } from "./activity.types";

interface ActivityLean {
  _id: Types.ObjectId;
  title: string;
  description?: string | null;
  categorySlug: string;
  occurredAt: Date;
  link?: { label: string; href: string } | null;
  status: "draft" | "published" | "archived";
  publishedAt?: Date | null;
  isSample?: boolean;
  needsReview?: boolean;
  source?: "manual" | "github" | "seed";
  sourceRef?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

function toDTO(doc: ActivityLean): ActivityDTO {
  return {
    id: doc._id.toString(),
    title: doc.title,
    description: doc.description ?? null,
    categorySlug: doc.categorySlug,
    occurredAt: toIsoDate(doc.occurredAt),
    link: doc.link ? { label: doc.link.label, href: doc.link.href } : null,
    publishedAt: doc.publishedAt ? toIsoDate(doc.publishedAt) : null,
    isSample: doc.isSample === true,
  };
}

function toAdminDTO(doc: ActivityLean): ActivityAdminDTO {
  return {
    ...toDTO(doc),
    status: doc.status,
    source: doc.source ?? "manual",
    sourceRef: doc.sourceRef ?? null,
    needsReview: doc.needsReview === true,
    createdAt: toIsoDate(doc.createdAt ?? new Date(0)),
    updatedAt: toIsoDate(doc.updatedAt ?? new Date(0)),
  };
}

function invalidateActivityCaches(): void {
  invalidateContent([CACHE_TAGS.activities], ["/", "/about"]);
}

export async function listPublishedActivities(
  rawFilters: Record<string, unknown> = {},
  options: { limit?: number; verifiedOnly?: boolean } = {},
): Promise<ActivityListPage> {
  await connectDB();
  const filters = activityFilterSchema.parse(rawFilters);
  const pageSize = options.limit ?? 12;
  const page = options.limit ? 1 : filters.page;
  const filter: QueryFilter<Activity> = { status: "published" };
  if (filters.category !== "all") filter.categorySlug = filters.category;
  if (options.verifiedOnly) {
    filter.isSample = mongoose.trusted({ $ne: true });
    filter.needsReview = mongoose.trusted({ $ne: true });
  }

  const [docs, total] = await Promise.all([
    ActivityModel.find(filter)
      .sort({ occurredAt: -1, createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean() as unknown as Promise<ActivityLean[]>,
    ActivityModel.countDocuments(filter),
  ]);

  return {
    items: docs.map(toDTO),
    total,
    page,
    pageSize,
    totalPages: total === 0 ? 0 : Math.ceil(total / pageSize),
  };
}

export async function createActivity(raw: unknown): Promise<ActivityAdminDTO> {
  const input = activityInputSchema.parse(raw);
  await connectDB();
  await assertCategoryExists("activity", input.categorySlug);

  const now = new Date();
  try {
    const created = await ActivityModel.create({
      title: input.title,
      description: input.description ?? null,
      categorySlug: input.categorySlug,
      occurredAt: input.occurredAt,
      link: input.link,
      status: input.status,
      publishedAt: resolvePublishedAt(null, input.status, now),
      isSample: input.isSample,
      needsReview: input.needsReview,
      source: input.source,
      sourceRef: input.sourceRef ?? null,
    });
    invalidateActivityCaches();
    return toAdminDTO(created as unknown as ActivityLean);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw conflictError(
        "An activity with this source reference already exists.",
        "ACTIVITY_EXISTS",
      );
    }
    throw error;
  }
}

export async function updateActivity(id: string, raw: unknown): Promise<ActivityAdminDTO> {
  const objectId = ensureObjectId(id);
  const input = activityInputSchema.parse(raw);
  await connectDB();
  const existing = (await ActivityModel.findById(
    objectId,
  ).lean()) as unknown as ActivityLean | null;
  if (!existing) throw notFoundError("Activity");
  await assertCategoryExists("activity", input.categorySlug);

  const now = new Date();
  try {
    const updated = (await ActivityModel.findByIdAndUpdate(
      objectId,
      {
        $set: {
          title: input.title,
          description: input.description ?? null,
          categorySlug: input.categorySlug,
          occurredAt: input.occurredAt,
          link: input.link,
          status: input.status,
          publishedAt: resolvePublishedAt(existing.publishedAt, input.status, now),
          isSample: input.isSample,
          needsReview: input.needsReview,
          source: input.source,
          sourceRef: input.sourceRef ?? null,
        },
      },
      { returnDocument: "after", runValidators: true },
    ).lean()) as unknown as ActivityLean | null;
    if (!updated) throw notFoundError("Activity");
    invalidateActivityCaches();
    return toAdminDTO(updated);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw conflictError(
        "An activity with this source reference already exists.",
        "ACTIVITY_EXISTS",
      );
    }
    throw error;
  }
}

export async function deleteActivity(id: string): Promise<{ id: string }> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const deleted = await ActivityModel.findByIdAndDelete(objectId).lean();
  if (!deleted) throw notFoundError("Activity");
  invalidateActivityCaches();
  return { id: objectId.toString() };
}

/** Admin list: every activity regardless of status, most recent first. */
export async function listAdminActivities(): Promise<ActivityAdminDTO[]> {
  await connectDB();
  const docs = (await ActivityModel.find()
    .sort({ occurredAt: -1, createdAt: -1 })
    .lean()) as unknown as ActivityLean[];
  return docs.map(toAdminDTO);
}

/** Admin-only lookup returning all statuses. */
export async function getAdminActivityById(id: string): Promise<ActivityAdminDTO | null> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const doc = (await ActivityModel.findById(objectId).lean()) as unknown as ActivityLean | null;
  return doc ? toAdminDTO(doc) : null;
}
