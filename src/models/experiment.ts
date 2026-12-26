import { Schema } from "mongoose";
import { EXPERIMENT_STATUSES } from "@/config/content";
import { isAllowedDemoKey } from "@/config/demo-registry";
import {
  createImageRefSchema,
  createSeoSchema,
  createStringArrayValidator,
  optionalHttps,
  slugField,
  tagArrayValidator,
} from "./shared";
import { defineModel } from "./define-model";

export { EXPERIMENT_STATUSES };

export type ExperimentStatus = (typeof EXPERIMENT_STATUSES)[number];

export interface Experiment {
  title: string;
  slug: string;
  previousSlugs: string[];
  summary: string;
  categorySlug: string;
  tags: string[];
  techStack: string[];
  thumbnail: {
    url: string;
    alt: string;
    isPlaceholder: boolean;
    width?: number;
    height?: number;
  } | null;
  description: string;
  demoKey: string | null;
  externalDemoUrl: string | null;
  repoUrl: string | null;
  featured: boolean;
  order: number;
  status: ExperimentStatus;
  publishedAt: Date | null;
  isSample: boolean;
  needsReview: boolean;
  seo: {
    title?: string;
    description?: string;
    ogImageUrl?: string;
    noIndex: boolean;
  };
  seedKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const experimentSchema = new Schema<Experiment>(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    slug: { ...slugField },
    previousSlugs: {
      type: [String],
      default: [],
      validate: {
        validator: (value: unknown): boolean =>
          Array.isArray(value) &&
          value.length <= 20 &&
          value.every(
            (item) => typeof item === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item),
          ),
        message: "Previous slugs must be valid lowercase slugs (max 20)",
      },
    },
    summary: { type: String, required: true, trim: true, minlength: 20, maxlength: 300 },
    categorySlug: { ...slugField, maxlength: 60 },
    tags: { type: [String], default: [], validate: tagArrayValidator },
    techStack: {
      type: [String],
      default: [],
      validate: createStringArrayValidator({ maxItems: 12, maxLength: 40 }),
    },
    thumbnail: { type: createImageRefSchema(), default: null },
    description: { type: String, default: "", trim: true, maxlength: 20_000 },
    demoKey: {
      type: String,
      default: null,
      validate: {
        validator: (value: string | null | undefined) => value == null || isAllowedDemoKey(value),
        message: "Demo key is not in the registered demo allowlist",
      },
    },
    externalDemoUrl: {
      type: String,
      default: null,
      trim: true,
      maxlength: 2048,
      validate: { validator: optionalHttps, message: "External demo URL must be https:// or null" },
    },
    repoUrl: {
      type: String,
      default: null,
      trim: true,
      maxlength: 2048,
      validate: { validator: optionalHttps, message: "Repository URL must be https:// or null" },
    },
    featured: { type: Boolean, default: false },
    order: { type: Number, default: 0, min: 0, max: 9999 },
    status: { type: String, enum: EXPERIMENT_STATUSES, default: "draft" },
    publishedAt: { type: Date, default: null },
    isSample: { type: Boolean, default: false },
    needsReview: { type: Boolean, default: false },
    seo: { type: createSeoSchema(), default: () => ({ noIndex: false }) },
    seedKey: { type: String, trim: true },
  },
  { timestamps: true },
);

experimentSchema.index({ slug: 1 }, { unique: true });
experimentSchema.index({ previousSlugs: 1 });
experimentSchema.index({ status: 1, order: 1 });
experimentSchema.index({ status: 1, categorySlug: 1 });
experimentSchema.index({ tags: 1 });
experimentSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
experimentSchema.index(
  { title: "text", summary: "text", description: "text", tags: "text" },
  { weights: { title: 10, summary: 5, tags: 4, description: 1 }, name: "experiment_text" },
);

export const ExperimentModel = defineModel<Experiment>("Experiment", experimentSchema);
