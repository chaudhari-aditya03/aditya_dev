import { z } from "zod";
import { CATEGORY_KINDS, CONTENT_STATUSES, PROJECT_STAGES } from "@/config/content";
import {
  galleryImageSchema,
  imageRefSchema,
  orderSchema,
  seoSchema,
  slugSchema,
  tagsSchema,
  httpsUrlSchema,
} from "@/lib/validation/common";
import {
  categoryParamSchema,
  enumParamSchema,
  firstSearchParam,
  optionalTextParamSchema,
  pageParamSchema,
  qParamSchema,
} from "@/features/shared/query";

const nullableText = (max: number) => z.string().trim().max(max).nullable();

const architectureDecisionSchema = z
  .object({
    title: z.string().trim().min(2).max(100),
    body: z.string().trim().min(2).max(500),
  })
  .strict();

const architectureInputSchema = z
  .object({
    summary: nullableText(6_000).optional(),
    diagram: imageRefSchema.nullable().optional(),
    decisions: z.array(architectureDecisionSchema).max(8).default([]),
  })
  .strict();

const featureInputSchema = z
  .object({
    title: z.string().trim().min(2).max(100),
    description: z.string().trim().min(2).max(400),
  })
  .strict();

const challengeInputSchema = z
  .object({
    title: z.string().trim().min(2).max(100),
    description: z.string().trim().min(2).max(500),
    resolution: z.string().trim().max(500).optional(),
  })
  .strict();

const linksInputSchema = z
  .object({
    github: httpsUrlSchema.nullable().default(null),
    live: httpsUrlSchema.nullable().default(null),
    repoNote: z.string().trim().min(1).max(100).optional(),
    liveNote: z.string().trim().min(1).max(100).optional(),
  })
  .strict();

/** Strict admin input schema for creating/updating a project. */
export const projectInputSchema = z
  .object({
    title: z.string().trim().min(2).max(120),
    slug: slugSchema,
    summary: z.string().trim().min(20).max(300),
    categorySlug: slugSchema.pipe(z.string().max(60)),
    tags: tagsSchema.default([]),
    techStack: z
      .array(z.string().trim().min(1).max(40))
      .min(1)
      .max(24)
      .transform((values) => Array.from(new Set(values))),
    thumbnail: imageRefSchema.nullable().default(null),
    gallery: z.array(galleryImageSchema).max(12).default([]),
    stage: z.enum(PROJECT_STAGES).default("in-progress"),
    stageNote: nullableText(100).optional(),
    role: nullableText(100).optional(),
    year: z.string().trim().max(20).nullable().optional(),
    overview: z.string().trim().max(12_000).default(""),
    problem: z.string().trim().max(6_000).nullable().optional(),
    solution: z.string().trim().max(6_000).nullable().optional(),
    architecture: architectureInputSchema.default({ decisions: [] }),
    features: z.array(featureInputSchema).max(12).default([]),
    challenges: z.array(challengeInputSchema).max(8).default([]),
    links: linksInputSchema.default({ github: null, live: null }),
    sanitizedNotice: nullableText(300).optional(),
    featured: z.boolean().default(false),
    order: orderSchema.default(0),
    status: z.enum(CONTENT_STATUSES).default("draft"),
    isSample: z.boolean().default(false),
    needsReview: z.boolean().default(false),
    seo: seoSchema.default({ noIndex: false }),
  })
  .strict();

export type ProjectInput = z.infer<typeof projectInputSchema>;

export const projectKindSchema = z.enum(CATEGORY_KINDS);

export const PROJECT_SORTS = ["featured", "newest", "az", "updated"] as const;
export type ProjectSort = (typeof PROJECT_SORTS)[number];

export const projectSortParamSchema = z.preprocess(
  firstSearchParam,
  z
    .string()
    .trim()
    .toLowerCase()
    .transform((value) => {
      if (value === "title") return "az";
      return value;
    })
    .pipe(z.enum(PROJECT_SORTS))
    .catch("featured"),
);

export const PROJECT_VIEWS = ["grid", "list"] as const;
export type ProjectViewParam = (typeof PROJECT_VIEWS)[number];

export const projectViewParamSchema = z.preprocess(
  firstSearchParam,
  z.string().trim().toLowerCase().pipe(z.enum(PROJECT_VIEWS)).catch("grid"),
);

/** Public explorer filter/search params (each preprocessor tolerates missing/array values). */
export const projectFilterSchema = z.object({
  q: qParamSchema,
  category: categoryParamSchema,
  tech: optionalTextParamSchema(40),
  stage: enumParamSchema(["all", ...PROJECT_STAGES] as const, "all"),
  sort: projectSortParamSchema,
  view: projectViewParamSchema,
  page: pageParamSchema,
});

export type ProjectFilters = z.infer<typeof projectFilterSchema>;
