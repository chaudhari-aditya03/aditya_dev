import { Schema } from "mongoose";
import { ARTICLE_STATUSES } from "@/config/content";
import { createImageRefSchema, createSeoSchema, slugField, tagArrayValidator } from "./shared";
import { defineModel } from "./define-model";

export { ARTICLE_STATUSES };

export type ArticleStatus = (typeof ARTICLE_STATUSES)[number];

export interface Article {
  title: string;
  slug: string;
  previousSlugs: string[];
  excerpt: string;
  categorySlug: string;
  tags: string[];
  coverImage: {
    url: string;
    alt: string;
    isPlaceholder: boolean;
    width?: number;
    height?: number;
  } | null;
  content: string;
  readingTimeMinutes: number;
  wordCount: number;
  featured: boolean;
  status: ArticleStatus;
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

const articleSchema = new Schema<Article>(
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
    excerpt: { type: String, required: true, trim: true, minlength: 40, maxlength: 320 },
    categorySlug: { ...slugField, maxlength: 60 },
    tags: { type: [String], default: [], validate: tagArrayValidator },
    coverImage: { type: createImageRefSchema(), default: null },
    content: { type: String, default: "", maxlength: 60_000 },
    readingTimeMinutes: { type: Number, default: 1, min: 1, max: 9999 },
    wordCount: { type: Number, default: 0, min: 0, max: 100_000 },
    featured: { type: Boolean, default: false },
    status: { type: String, enum: ARTICLE_STATUSES, default: "draft" },
    publishedAt: { type: Date, default: null },
    isSample: { type: Boolean, default: false },
    needsReview: { type: Boolean, default: false },
    seo: { type: createSeoSchema(), default: () => ({ noIndex: false }) },
    seedKey: { type: String, trim: true },
  },
  { timestamps: true },
);

articleSchema.index({ slug: 1 }, { unique: true });
articleSchema.index({ previousSlugs: 1 });
articleSchema.index({ status: 1, publishedAt: -1 });
articleSchema.index({ status: 1, categorySlug: 1, publishedAt: -1 });
articleSchema.index({ status: 1, featured: 1, publishedAt: -1 });
articleSchema.index({ tags: 1 });
articleSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
articleSchema.index(
  { title: "text", excerpt: "text", tags: "text", content: "text" },
  { weights: { title: 10, excerpt: 5, tags: 4, content: 1 }, name: "article_text" },
);

export const ArticleModel = defineModel<Article>("Article", articleSchema);
