import { Schema } from "mongoose";
import { LEARNING_KINDS, LEARNING_DIFFICULTIES, LEARNING_STATUSES } from "@/config/content";
import { createMaxItemsValidator, createSeoSchema, slugField, tagArrayValidator } from "./shared";
import { defineModel } from "./define-model";

export { LEARNING_KINDS, LEARNING_DIFFICULTIES, LEARNING_STATUSES };

export type LearningKind = (typeof LEARNING_KINDS)[number];
export type LearningDifficulty = (typeof LEARNING_DIFFICULTIES)[number];
export type LearningStatus = (typeof LEARNING_STATUSES)[number];

export interface RoadmapStep {
  title: string;
  description: string;
  resourceSlugs?: string[];
}

export interface ExternalReference {
  title: string;
  url: string;
}

export interface LearningResource {
  title: string;
  slug: string;
  previousSlugs: string[];
  kind: LearningKind;
  categorySlug: string;
  difficulty: LearningDifficulty;
  summary: string;
  content: string;
  roadmapSteps: RoadmapStep[];
  externalReferences: ExternalReference[];
  tags: string[];
  estimatedReadMinutes: number;
  wordCount: number;
  featured: boolean;
  status: LearningStatus;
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

const roadmapStepSchema = new Schema<RoadmapStep>(
  {
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    description: { type: String, required: true, trim: true, minlength: 2, maxlength: 500 },
    resourceSlugs: {
      type: [String],
      default: undefined,
      validate: {
        validator: (value: unknown): boolean =>
          value === undefined ||
          (Array.isArray(value) &&
            value.length <= 14 &&
            value.every(
              (item) => typeof item === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item),
            )),
        message: "Resource slugs must be valid lowercase slugs (max 14)",
      },
    },
  },
  { _id: false },
);

const externalReferenceSchema = new Schema<ExternalReference>(
  {
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    url: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
      validate: {
        validator: (value: string) => /^https:\/\/\S+$/i.test(value) && value.length <= 2048,
        message: "Reference URL must be an https:// URL",
      },
    },
  },
  { _id: false },
);

const learningResourceSchema = new Schema<LearningResource>(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 140 },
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
    kind: { type: String, required: true, enum: LEARNING_KINDS },
    categorySlug: { ...slugField, maxlength: 60 },
    difficulty: { type: String, enum: LEARNING_DIFFICULTIES, default: "beginner" },
    summary: { type: String, required: true, trim: true, minlength: 30, maxlength: 300 },
    content: { type: String, default: "", maxlength: 60_000 },
    roadmapSteps: { type: [roadmapStepSchema], default: [], validate: createMaxItemsValidator(14) },
    externalReferences: {
      type: [externalReferenceSchema],
      default: [],
      validate: createMaxItemsValidator(12),
    },
    tags: { type: [String], default: [], validate: tagArrayValidator },
    estimatedReadMinutes: { type: Number, default: 1, min: 1, max: 9999 },
    wordCount: { type: Number, default: 0, min: 0, max: 100_000 },
    featured: { type: Boolean, default: false },
    status: { type: String, enum: LEARNING_STATUSES, default: "draft" },
    publishedAt: { type: Date, default: null },
    isSample: { type: Boolean, default: false },
    needsReview: { type: Boolean, default: false },
    seo: { type: createSeoSchema(), default: () => ({ noIndex: false }) },
    seedKey: { type: String, trim: true },
  },
  { timestamps: true },
);

learningResourceSchema.index({ slug: 1 }, { unique: true });
learningResourceSchema.index({ previousSlugs: 1 });
learningResourceSchema.index({ status: 1, publishedAt: -1 });
learningResourceSchema.index({ status: 1, categorySlug: 1, difficulty: 1 });
learningResourceSchema.index({ status: 1, kind: 1 });
learningResourceSchema.index({ status: 1, featured: 1, publishedAt: -1 });
learningResourceSchema.index({ tags: 1 });
learningResourceSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
learningResourceSchema.index(
  { title: "text", summary: "text", tags: "text", content: "text" },
  { weights: { title: 10, summary: 5, tags: 4, content: 1 }, name: "learning_text" },
);

export const LearningResourceModel = defineModel<LearningResource>(
  "LearningResource",
  learningResourceSchema,
);
