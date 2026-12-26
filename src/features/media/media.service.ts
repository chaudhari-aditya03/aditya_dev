import "server-only";
import type { Types } from "mongoose";
import { AppError } from "@/lib/errors";
import { connectDB } from "@/lib/db/mongodb";
import {
  buildMediaUrl,
  extractMediaAssetId,
  processImage,
  sanitizeOriginalName,
} from "@/lib/media";
import { toIsoDate } from "@/lib/serialization";
import { AdminUserModel } from "@/models/admin-user";
import { ArticleModel } from "@/models/article";
import { ExperimentModel } from "@/models/experiment";
import { LearningResourceModel } from "@/models/learning-resource";
import { MediaAssetModel, type MediaAsset } from "@/models/media-asset";
import { ProfileModel } from "@/models/profile";
import { ProjectModel } from "@/models/project";
import { SiteSettingsModel } from "@/models/site-settings";
import { ensureObjectId, notFoundError, validationError } from "@/features/shared/service";
import { mediaAltSchema, mediaUploadMetaSchema } from "./media.schema";
import type { MediaAssetDTO, MediaAssetFileDTO, MediaReferenceUsage } from "./media.types";

interface MediaAssetLean {
  _id: Types.ObjectId;
  kind?: "image";
  mimeType: "image/webp";
  data?: Buffer;
  size: number;
  width: number;
  height: number;
  alt?: string | null;
  originalName?: string | null;
  sourceMime: "image/jpeg" | "image/png" | "image/webp";
  uploadedBy: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

function toMediaDTO(doc: MediaAssetLean): MediaAssetDTO {
  return {
    id: doc._id.toString(),
    url: buildMediaUrl(doc._id.toString()),
    kind: "image",
    mimeType: doc.mimeType,
    sourceMime: doc.sourceMime,
    size: doc.size,
    width: doc.width,
    height: doc.height,
    alt: doc.alt ?? null,
    originalName: doc.originalName ?? null,
    uploadedBy: doc.uploadedBy.toString(),
    createdAt: toIsoDate(doc.createdAt ?? new Date(0)),
    updatedAt: toIsoDate(doc.updatedAt ?? new Date(0)),
  };
}

export interface CreateMediaAssetInput {
  adminId: string;
  buffer: Buffer;
  alt?: string | null;
  originalName?: string | null;
}

/**
 * Validate, re-encode to WebP, and store an uploaded image.
 * Width/height always come from the processed output, never the client.
 */
export async function createMediaAsset(input: CreateMediaAssetInput): Promise<MediaAssetDTO> {
  const adminId = ensureObjectId(input.adminId, "Invalid admin id");
  const meta = mediaUploadMetaSchema.parse({
    ...(input.alt !== undefined ? { alt: input.alt } : {}),
    ...(input.originalName !== undefined ? { originalName: input.originalName } : {}),
  });

  await connectDB();
  const adminExists = await AdminUserModel.exists({ _id: adminId, isActive: true });
  if (!adminExists) {
    throw new AppError("An active admin account is required to upload media.", {
      code: "UNAUTHORIZED",
      status: 401,
    });
  }

  const processed = await processImage(input.buffer);

  const created = await MediaAssetModel.create({
    kind: "image",
    mimeType: processed.mimeType,
    data: processed.buffer,
    size: processed.size,
    width: processed.width,
    height: processed.height,
    alt: meta.alt ?? null,
    originalName: sanitizeOriginalName(meta.originalName ?? null),
    sourceMime: processed.sourceMime,
    uploadedBy: adminId,
  });

  return toMediaDTO(created as unknown as MediaAssetLean);
}

/** Convert lean BSON binary output (or a plain Buffer) into bytes safe for HTTP. */
function toMediaBuffer(value: unknown): Buffer | null {
  if (Buffer.isBuffer(value)) return value;
  if (value instanceof Uint8Array) {
    return Buffer.from(value.buffer, value.byteOffset, value.byteLength);
  }
  if (value instanceof ArrayBuffer) return Buffer.from(value);
  if (value && typeof value === "object" && "buffer" in value) {
    const inner = (value as { buffer?: unknown }).buffer;
    if (Buffer.isBuffer(inner)) return inner;
    if (inner instanceof Uint8Array) {
      return Buffer.from(inner.buffer, inner.byteOffset, inner.byteLength);
    }
  }
  return null;
}

/** Read binary bytes for the media-serving route (selects `+data` explicitly). */
export async function getMediaAssetFile(id: string): Promise<MediaAssetFileDTO | null> {
  if (!extractMediaAssetId(buildMediaUrl(id))) return null;
  await connectDB();

  const doc = (await MediaAssetModel.findById(id)
    .select("+data")
    .lean()) as unknown as MediaAssetLean | null;
  if (!doc) return null;
  const buffer = toMediaBuffer(doc.data);
  if (!buffer || buffer.length === 0) return null;

  return {
    buffer,
    mimeType: doc.mimeType,
    size: doc.size,
    width: doc.width,
    height: doc.height,
    createdAt: toIsoDate(doc.createdAt ?? new Date(0)),
    updatedAt: toIsoDate(doc.updatedAt ?? new Date(0)),
  };
}

/** Admin media library list (never returns binary bytes). */
export async function listMediaAssets(): Promise<MediaAssetDTO[]> {
  await connectDB();
  const docs = (await MediaAssetModel.find()
    .select("-data")
    .sort({ createdAt: -1 })
    .lean()) as unknown as MediaAssetLean[];
  return docs.map(toMediaDTO);
}

export async function updateMediaAssetAlt(id: string, rawAlt: unknown): Promise<MediaAssetDTO> {
  const objectId = ensureObjectId(id);
  const alt = mediaAltSchema.parse(rawAlt);
  await connectDB();

  const updated = (await MediaAssetModel.findByIdAndUpdate(
    objectId,
    { $set: { alt } },
    { returnDocument: "after", runValidators: true },
  )
    .select("-data")
    .lean()) as unknown as MediaAssetLean | null;
  if (!updated) throw notFoundError("Media asset");
  return toMediaDTO(updated);
}

interface ReferenceRule {
  name: string;
  model: {
    countDocuments(filter: Record<string, unknown>): Promise<number>;
  };
  fields: readonly string[];
}

const MEDIA_REFERENCE_RULES: readonly ReferenceRule[] = [
  {
    name: "profile",
    model: ProfileModel,
    fields: ["avatarUrl", "resume.url"],
  },
  {
    name: "siteSettings",
    model: SiteSettingsModel,
    fields: ["defaultSeo.ogImageUrl"],
  },
  {
    name: "projects",
    model: ProjectModel,
    fields: ["thumbnail.url", "gallery.url", "architecture.diagram.url"],
  },
  {
    name: "articles",
    model: ArticleModel,
    fields: ["coverImage.url", "seo.ogImageUrl"],
  },
  {
    name: "learningResources",
    model: LearningResourceModel,
    fields: ["seo.ogImageUrl"],
  },
  {
    name: "experiments",
    model: ExperimentModel,
    fields: ["thumbnail.url", "seo.ogImageUrl"],
  },
];

function mediaUrlPattern(id: string): RegExp {
  return new RegExp(`^/api/media/${id}(?:[?#].*)?$`);
}

/** Count content/settings references to an uploaded media asset. */
export async function getMediaReferenceUsage(id: string): Promise<MediaReferenceUsage> {
  const objectId = ensureObjectId(id);
  const normalizedId = objectId.toString().toLowerCase();
  const pattern = mediaUrlPattern(normalizedId);
  await connectDB();

  const counts: Record<string, number> = {};
  let total = 0;

  for (const rule of MEDIA_REFERENCE_RULES) {
    const count = await rule.model.countDocuments({
      $or: rule.fields.map((field) => ({ [field]: pattern })),
    });
    if (count > 0) {
      counts[rule.name] = count;
      total += count;
    }
  }

  return { total, counts };
}

/** Delete an unused media asset; blocks with `MEDIA_IN_USE` while referenced. */
export async function deleteMediaAsset(id: string): Promise<{ id: string }> {
  const objectId = ensureObjectId(id);
  await connectDB();

  const existing = await MediaAssetModel.exists({ _id: objectId });
  if (!existing) throw notFoundError("Media asset");

  const usage = await getMediaReferenceUsage(objectId.toString());
  if (usage.total > 0) {
    throw new AppError(
      `Cannot delete this media asset — it is referenced by ${usage.total} content item(s).`,
      { code: "MEDIA_IN_USE", status: 409 },
    );
  }

  await MediaAssetModel.deleteOne({ _id: objectId });
  return { id: objectId.toString() };
}

export function assertSafeMediaQueryId(id: string): void {
  if (!/^[0-9a-f]{24}$/i.test(id)) {
    throw validationError("Invalid media id", "INVALID_MEDIA_ID");
  }
}

export type MediaAssetDocument = MediaAsset;
