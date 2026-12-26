import { Schema } from "mongoose";
import { PROJECT_STAGES, CONTENT_STATUSES } from "@/config/content";
import {
  createImageRefSchema,
  createMaxItemsValidator,
  createSeoSchema,
  optionalHttps,
  slugField,
  tagArrayValidator,
} from "./shared";
import { defineModel } from "./define-model";

export { PROJECT_STAGES, CONTENT_STATUSES };

export type ProjectStage = (typeof PROJECT_STAGES)[number];
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export interface ProjectArchitectureDecision {
  title: string;
  body: string;
}

export interface ProjectArchitecture {
  summary?: string;
  diagram?: {
    url: string;
    alt: string;
    isPlaceholder: boolean;
    width?: number;
    height?: number;
  } | null;
  decisions: ProjectArchitectureDecision[];
}

export interface ProjectFeature {
  title: string;
  description: string;
}

export interface ProjectChallenge {
  title: string;
  description: string;
  resolution?: string;
}

export interface Project {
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
  gallery: {
    url: string;
    alt: string;
    isPlaceholder: boolean;
    width?: number;
    height?: number;
    caption?: string;
  }[];
  stage: ProjectStage;
  stageNote?: string | null;
  role?: string | null;
  year?: string | null;
  overview: string;
  problem?: string;
  solution?: string;
  architecture: ProjectArchitecture;
  features: ProjectFeature[];
  challenges: ProjectChallenge[];
  links: {
    github: string | null;
    live: string | null;
    repoNote?: string;
    liveNote?: string;
  };
  sanitizedNotice: string | null;
  featured: boolean;
  order: number;
  status: ContentStatus;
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

const architectureDecisionSchema = new Schema<ProjectArchitectureDecision>(
  {
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    body: { type: String, required: true, trim: true, minlength: 2, maxlength: 500 },
  },
  { _id: false },
);

const architectureSchema = new Schema<ProjectArchitecture>(
  {
    summary: { type: String, trim: true, maxlength: 6000 },
    diagram: { type: createImageRefSchema(), default: null },
    decisions: {
      type: [architectureDecisionSchema],
      default: [],
      validate: createMaxItemsValidator(8),
    },
  },
  { _id: false },
);

const featureSchema = new Schema<ProjectFeature>(
  {
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    description: { type: String, required: true, trim: true, minlength: 2, maxlength: 400 },
  },
  { _id: false },
);

const challengeSchema = new Schema<ProjectChallenge>(
  {
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    description: { type: String, required: true, trim: true, minlength: 2, maxlength: 500 },
    resolution: { type: String, trim: true, maxlength: 500 },
  },
  { _id: false },
);

const linksSchema = new Schema<Project["links"]>(
  {
    github: {
      type: String,
      default: null,
      trim: true,
      maxlength: 2048,
      validate: { validator: optionalHttps, message: "GitHub URL must be an https URL or null" },
    },
    live: {
      type: String,
      default: null,
      trim: true,
      maxlength: 2048,
      validate: { validator: optionalHttps, message: "Live URL must be an https URL or null" },
    },
    repoNote: { type: String, trim: true, maxlength: 100 },
    liveNote: { type: String, trim: true, maxlength: 100 },
  },
  { _id: false },
);

const projectSchema = new Schema<Project>(
  {
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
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
      required: true,
      validate: {
        validator: (value: unknown): boolean =>
          Array.isArray(value) &&
          value.length >= 1 &&
          value.length <= 24 &&
          value.every(
            (item) =>
              typeof item === "string" && item.trim().length >= 1 && item.trim().length <= 40,
          ),
        message: "Tech stack must contain 1–24 items of at most 40 characters",
      },
    },
    thumbnail: { type: createImageRefSchema(), default: null },
    gallery: {
      type: [createImageRefSchema({ caption: true })],
      default: [],
      validate: createMaxItemsValidator(12),
    },
    stage: { type: String, enum: PROJECT_STAGES, default: "in-progress" },
    stageNote: { type: String, default: null, trim: true, maxlength: 100 },
    role: { type: String, default: null, trim: true, maxlength: 100 },
    year: { type: String, default: null, trim: true, maxlength: 20 },
    overview: { type: String, default: "", trim: true, maxlength: 12_000 },
    problem: { type: String, default: "", trim: true, maxlength: 6_000 },
    solution: { type: String, default: "", trim: true, maxlength: 6_000 },
    architecture: {
      type: architectureSchema,
      default: () => ({ diagram: null, decisions: [] }),
    },
    features: { type: [featureSchema], default: [], validate: createMaxItemsValidator(12) },
    challenges: { type: [challengeSchema], default: [], validate: createMaxItemsValidator(8) },
    links: {
      type: linksSchema,
      default: () => ({ github: null, live: null }),
    },
    sanitizedNotice: { type: String, default: null, trim: true, maxlength: 300 },
    featured: { type: Boolean, default: false },
    order: { type: Number, default: 0, min: 0, max: 9999 },
    status: { type: String, enum: CONTENT_STATUSES, default: "draft" },
    publishedAt: { type: Date, default: null },
    isSample: { type: Boolean, default: false },
    needsReview: { type: Boolean, default: false },
    seo: { type: createSeoSchema(), default: () => ({ noIndex: false }) },
    seedKey: { type: String, trim: true },
  },
  { timestamps: true },
);

projectSchema.index({ slug: 1 }, { unique: true });
projectSchema.index({ previousSlugs: 1 });
projectSchema.index({ status: 1, featured: 1, order: 1 });
projectSchema.index({ status: 1, categorySlug: 1, publishedAt: -1 });
projectSchema.index({ status: 1, techStack: 1 });
projectSchema.index({ status: 1, tags: 1 });
projectSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
projectSchema.index(
  { title: "text", summary: "text", techStack: "text", tags: "text", overview: "text" },
  { weights: { title: 10, techStack: 5, summary: 4, tags: 3, overview: 1 }, name: "project_text" },
);

export const ProjectModel = defineModel<Project>("Project", projectSchema);
