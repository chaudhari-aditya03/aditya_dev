import { Schema, type Types } from "mongoose";
import { MEDIA_SOURCE_MIMES } from "@/config/content";
import { defineModel } from "./define-model";

export { MEDIA_SOURCE_MIMES };

export const MEDIA_MAX_PROCESSED_BYTES = 2 * 1024 * 1024;
export type MediaSourceMime = (typeof MEDIA_SOURCE_MIMES)[number];

export interface MediaAsset {
  kind: "image";
  mimeType: "image/webp";
  data: Buffer;
  size: number;
  width: number;
  height: number;
  alt: string | null;
  originalName: string | null;
  sourceMime: MediaSourceMime;
  uploadedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const mediaAssetSchema = new Schema<MediaAsset>(
  {
    kind: { type: String, enum: ["image"], default: "image" },
    mimeType: { type: String, enum: ["image/webp"], required: true, default: "image/webp" },
    data: {
      type: Buffer,
      required: true,
      select: false,
      validate: {
        validator: (value: Buffer) =>
          Buffer.isBuffer(value) && value.length > 0 && value.length <= MEDIA_MAX_PROCESSED_BYTES,
        message: `Image data must be between 1 byte and ${MEDIA_MAX_PROCESSED_BYTES} bytes`,
      },
    },
    size: {
      type: Number,
      required: true,
      min: 1,
      max: MEDIA_MAX_PROCESSED_BYTES,
      validate: {
        validator: (value: number) => Number.isInteger(value),
        message: "Media size must be an integer number of bytes",
      },
    },
    width: {
      type: Number,
      required: true,
      min: 1,
      max: 10_000,
      validate: {
        validator: (value: number) => Number.isInteger(value),
        message: "Media width must be an integer",
      },
    },
    height: {
      type: Number,
      required: true,
      min: 1,
      max: 10_000,
      validate: {
        validator: (value: number) => Number.isInteger(value),
        message: "Media height must be an integer",
      },
    },
    alt: { type: String, default: null, trim: true, maxlength: 160 },
    originalName: { type: String, default: null, trim: true, maxlength: 160 },
    sourceMime: { type: String, required: true, enum: MEDIA_SOURCE_MIMES },
    uploadedBy: { type: Schema.Types.ObjectId, ref: "AdminUser", required: true },
  },
  { timestamps: true },
);

mediaAssetSchema.index({ createdAt: -1 });
mediaAssetSchema.index({ uploadedBy: 1 });

export const MediaAssetModel = defineModel<MediaAsset>("MediaAsset", mediaAssetSchema);
