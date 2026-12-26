import { Schema } from "mongoose";
import { ACTIVITY_STATUSES, ACTIVITY_SOURCES } from "@/config/content";
import { isValidSlugValue, optionalLinkUrl } from "./shared";
import { defineModel } from "./define-model";

export { ACTIVITY_STATUSES, ACTIVITY_SOURCES };

export type ActivityStatus = (typeof ACTIVITY_STATUSES)[number];
export type ActivitySource = (typeof ACTIVITY_SOURCES)[number];

export interface ActivityLink {
  label: string;
  href: string;
}

export interface Activity {
  title: string;
  description?: string | null;
  categorySlug: string;
  occurredAt: Date;
  link: ActivityLink | null;
  status: ActivityStatus;
  publishedAt: Date | null;
  isSample: boolean;
  needsReview: boolean;
  source: ActivitySource;
  sourceRef: string | null;
  seedKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const activityLinkSchema = new Schema<ActivityLink>(
  {
    label: { type: String, required: true, trim: true, minlength: 1, maxlength: 40 },
    href: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
      validate: {
        validator: (value: string) => !value.startsWith("//") && optionalLinkUrl(value),
        message: "Activity link must be an internal /path or https:// URL",
      },
    },
  },
  { _id: false },
);

const activitySchema = new Schema<Activity>(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    description: { type: String, default: null, trim: true, maxlength: 280 },
    categorySlug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 60,
      validate: {
        validator: (value: string) => isValidSlugValue(value, 60),
        message: "Category slug must use lowercase letters, numbers, and single hyphens",
      },
    },
    occurredAt: { type: Date, required: true },
    link: { type: activityLinkSchema, default: null },
    status: { type: String, enum: ACTIVITY_STATUSES, default: "draft" },
    publishedAt: { type: Date, default: null },
    isSample: { type: Boolean, default: false },
    needsReview: { type: Boolean, default: false },
    source: { type: String, enum: ACTIVITY_SOURCES, default: "manual" },
    sourceRef: { type: String, default: null, trim: true, maxlength: 200 },
    seedKey: { type: String, trim: true },
  },
  { timestamps: true },
);

activitySchema.index({ status: 1, occurredAt: -1 });
activitySchema.index({ status: 1, categorySlug: 1, occurredAt: -1 });
// Unique only when `sourceRef` is actually set (e.g. a future GitHub sync id):
// a plain sparse compound index would still index `sourceRef: null` because
// `source` is always present, allowing only one manual/seed activity per source.
activitySchema.index(
  { source: 1, sourceRef: 1 },
  {
    unique: true,
    partialFilterExpression: { sourceRef: { $type: "string" } },
  },
);
activitySchema.index({ seedKey: 1 }, { unique: true, sparse: true });

export const ActivityModel = defineModel<Activity>("Activity", activitySchema);
