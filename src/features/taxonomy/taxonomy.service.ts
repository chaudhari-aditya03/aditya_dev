import "server-only";
import mongoose, { type Types } from "mongoose";
import { CACHE_TAGS, invalidateContent } from "@/lib/cache";
import { connectDB } from "@/lib/db/mongodb";
import { AppError } from "@/lib/errors";
import { ActivityModel } from "@/models/activity";
import { ArticleModel } from "@/models/article";
import { CategoryModel, type CategoryKind } from "@/models/category";
import { CollaborationOpportunityModel } from "@/models/collaboration-opportunity";
import { CollaborationRequestModel } from "@/models/collaboration-request";
import { ExperimentModel } from "@/models/experiment";
import { LearningResourceModel } from "@/models/learning-resource";
import { ProjectModel } from "@/models/project";
import { SkillModel } from "@/models/skill";
import {
  conflictError,
  ensureObjectId,
  isDuplicateKeyError,
  notFoundError,
  validationError,
} from "@/features/shared/service";
import { categoryInputSchema, type CategoryInput } from "./taxonomy.schema";

export interface CategoryDTO {
  id: string;
  kind: CategoryKind;
  name: string;
  slug: string;
  description: string | null;
  iconKey: string | null;
  order: number;
}

export interface CategoryWithVisibilityDTO extends CategoryDTO {
  isVisible: boolean;
}

interface CategoryLean {
  _id: Types.ObjectId;
  kind: CategoryKind;
  name: string;
  slug: string;
  description?: string | null;
  iconKey?: string | null;
  order?: number;
  isVisible?: boolean;
  seedKey?: string;
}

function toCategoryDTO(doc: CategoryLean): CategoryDTO {
  return {
    id: doc._id.toString(),
    kind: doc.kind,
    name: doc.name,
    slug: doc.slug,
    description: doc.description ?? null,
    iconKey: doc.iconKey ?? null,
    order: doc.order ?? 0,
  };
}

function toCategoryWithVisibilityDTO(doc: CategoryLean): CategoryWithVisibilityDTO {
  return { ...toCategoryDTO(doc), isVisible: doc.isVisible !== false };
}

/** Check category existence for the correct taxonomy kind (service-level FK guard). */
export async function categoryExists(kind: CategoryKind, slug: string): Promise<boolean> {
  await connectDB();
  return Boolean(await CategoryModel.exists({ kind, slug }));
}

export async function assertCategoryExists(kind: CategoryKind, slug: string): Promise<void> {
  if (!(await categoryExists(kind, slug))) {
    throw new AppError(`Category "${slug}" does not exist for ${kind}.`, {
      code: "INVALID_CATEGORY",
      status: 400,
    });
  }
}

export async function listCategories(
  kind?: CategoryKind,
  options: { includeHidden?: boolean } = {},
): Promise<CategoryDTO[]> {
  await connectDB();

  const filter: Record<string, unknown> = {};
  if (kind) filter.kind = kind;
  if (!options.includeHidden) filter.isVisible = true;

  const docs = (await CategoryModel.find(filter)
    .sort({ kind: 1, order: 1, name: 1 })
    .lean()) as unknown as CategoryLean[];

  return docs.map(toCategoryDTO);
}

export async function listCategoriesWithVisibility(
  kind: CategoryKind,
): Promise<CategoryWithVisibilityDTO[]> {
  await connectDB();
  const docs = (await CategoryModel.find({ kind })
    .sort({ order: 1, name: 1 })
    .lean()) as unknown as CategoryLean[];
  return docs.map(toCategoryWithVisibilityDTO);
}

export async function listCategorySlugs(kind: CategoryKind): Promise<string[]> {
  await connectDB();
  const docs = (await CategoryModel.find({ kind })
    .select("slug")
    .sort({ order: 1 })
    .lean()) as unknown as Array<{
    slug: string;
  }>;
  return docs.map((doc) => doc.slug);
}

export async function findCategoryBySlug(
  kind: CategoryKind,
  slug: string,
): Promise<CategoryDTO | null> {
  await connectDB();
  const doc = (await CategoryModel.findOne({
    kind,
    slug,
  }).lean()) as unknown as CategoryLean | null;
  return doc ? toCategoryDTO(doc) : null;
}

/** Domain cache tags invalidated when a category of this kind changes. */
const KIND_CACHE_TAGS: Record<CategoryKind, string> = {
  project: CACHE_TAGS.projects,
  article: CACHE_TAGS.articles,
  learning: CACHE_TAGS.learning,
  skill: CACHE_TAGS.skills,
  experiment: CACHE_TAGS.experiments,
  activity: CACHE_TAGS.activities,
  collaboration: CACHE_TAGS.opportunities,
};

interface CascadeTarget {
  model: {
    updateMany(
      filter: Record<string, unknown>,
      update: Record<string, unknown>,
    ): Promise<{ modifiedCount?: number }>;
    countDocuments(filter: Record<string, unknown>): Promise<number>;
  };
  field: string;
}

function cascadeTargets(kind: CategoryKind): CascadeTarget[] {
  const byKind: Record<CategoryKind, CascadeTarget[]> = {
    project: [{ model: ProjectModel, field: "categorySlug" }],
    article: [{ model: ArticleModel, field: "categorySlug" }],
    learning: [{ model: LearningResourceModel, field: "categorySlug" }],
    skill: [{ model: SkillModel, field: "categorySlug" }],
    experiment: [{ model: ExperimentModel, field: "categorySlug" }],
    activity: [{ model: ActivityModel, field: "categorySlug" }],
    collaboration: [
      { model: CollaborationOpportunityModel, field: "categorySlug" },
      { model: CollaborationRequestModel, field: "collaborationType" },
    ],
  };
  // The model's updateMany signature is narrower than the structural interface.
  return byKind[kind] as unknown as CascadeTarget[];
}

export interface CategoryUsage {
  kind: CategoryKind;
  slug: string;
  total: number;
  counts: Record<string, number>;
}

/** Count documents referencing a category slug (including archived/requests). */
export async function getCategoryUsage(kind: CategoryKind, slug: string): Promise<CategoryUsage> {
  await connectDB();
  const targets = cascadeTargets(kind);
  const counts: Record<string, number> = {};
  let total = 0;

  for (const target of targets) {
    const count = await target.model.countDocuments({ [target.field]: slug });
    counts[target.field] = count;
    total += count;
  }

  return { kind, slug, total, counts };
}

export async function createCategory(raw: unknown): Promise<CategoryWithVisibilityDTO> {
  const input: CategoryInput = categoryInputSchema.parse(raw);
  await connectDB();

  if (await CategoryModel.exists({ kind: input.kind, slug: input.slug })) {
    throw conflictError(
      `Category slug "${input.slug}" already exists for ${input.kind}.`,
      "CATEGORY_EXISTS",
    );
  }

  try {
    const created = await CategoryModel.create({
      kind: input.kind,
      name: input.name,
      slug: input.slug,
      description: input.description ?? null,
      iconKey: input.iconKey ?? null,
      order: input.order,
      isVisible: input.isVisible,
    });
    invalidateContent([CACHE_TAGS.taxonomy, KIND_CACHE_TAGS[input.kind]], ["/", "/projects"]);
    return toCategoryWithVisibilityDTO(created as unknown as CategoryLean);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw conflictError(
        `Category slug "${input.slug}" already exists for ${input.kind}.`,
        "CATEGORY_EXISTS",
      );
    }
    throw error;
  }
}

/**
 * Update a category. Renaming a slug cascades to every referencing collection
 * (content and historical collaboration requests) sequentially; a failure
 * part-way is surfaced and the admin should retry (standalone MongoDB does not
 * support multi-document transactions; documented in the architecture docs).
 */
export async function updateCategory(id: string, raw: unknown): Promise<CategoryWithVisibilityDTO> {
  const objectId = ensureObjectId(id);
  const input: CategoryInput = categoryInputSchema.parse(raw);
  await connectDB();

  const existing = (await CategoryModel.findById(
    objectId,
  ).lean()) as unknown as CategoryLean | null;
  if (!existing) throw notFoundError("Category");
  if (input.kind !== existing.kind) {
    throw validationError("A category's kind cannot be changed after creation.");
  }

  const slugChanged = input.slug !== existing.slug;
  if (slugChanged) {
    const collision = await CategoryModel.exists({
      kind: existing.kind,
      slug: input.slug,
      _id: mongoose.trusted({ $ne: objectId }),
    });
    if (collision) {
      throw conflictError(
        `Category slug "${input.slug}" already exists for ${existing.kind}.`,
        "CATEGORY_EXISTS",
      );
    }
  }

  const updated = (await CategoryModel.findByIdAndUpdate(
    objectId,
    {
      $set: {
        name: input.name,
        slug: input.slug,
        description: input.description ?? null,
        iconKey: input.iconKey ?? null,
        order: input.order,
        isVisible: input.isVisible,
      },
    },
    { returnDocument: "after", runValidators: true },
  ).lean()) as unknown as CategoryLean | null;
  if (!updated) throw notFoundError("Category");

  if (slugChanged) {
    for (const target of cascadeTargets(existing.kind)) {
      await target.model.updateMany(
        { [target.field]: existing.slug },
        { $set: { [target.field]: input.slug } },
      );
    }
    // Keep current content slugs' previousSlugs intact; only category fields cascade.
  }

  invalidateContent([CACHE_TAGS.taxonomy, KIND_CACHE_TAGS[existing.kind]], ["/", "/projects"]);
  return toCategoryWithVisibilityDTO(updated);
}

/** Delete only when no document (including archived content/requests) references the category. */
export async function deleteCategory(
  id: string,
): Promise<{ id: string; kind: CategoryKind; slug: string }> {
  const objectId = ensureObjectId(id);
  await connectDB();

  const existing = (await CategoryModel.findById(
    objectId,
  ).lean()) as unknown as CategoryLean | null;
  if (!existing) throw notFoundError("Category");

  const usage = await getCategoryUsage(existing.kind, existing.slug);
  if (usage.total > 0) {
    throw new AppError(
      `Cannot delete category "${existing.slug}" — it is referenced by ${usage.total} item(s). Reassign them first.`,
      { code: "CATEGORY_IN_USE", status: 409 },
    );
  }

  await CategoryModel.deleteOne({ _id: objectId });
  invalidateContent([CACHE_TAGS.taxonomy, KIND_CACHE_TAGS[existing.kind]], ["/", "/projects"]);
  return { id: objectId.toString(), kind: existing.kind, slug: existing.slug };
}

/** Distinct tag usage across tagged content collections (admin taxonomy). */
export interface TagUsageEntry {
  tag: string;
  projects: number;
  articles: number;
  learning: number;
  experiments: number;
  total: number;
}

interface TaggedCollection {
  find(
    filter: Record<string, unknown>,
    projection?: Record<string, number>,
  ): { lean(): Promise<unknown> };
  updateOne(filter: Record<string, unknown>, update: Record<string, unknown>): Promise<unknown>;
  updateMany(
    filter: Record<string, unknown>,
    update: Record<string, unknown>,
  ): Promise<{ modifiedCount?: number }>;
}

const TAGGED_MODELS: Array<{
  key: "projects" | "articles" | "learning" | "experiments";
  model: TaggedCollection;
}> = [
  { key: "projects", model: ProjectModel as unknown as TaggedCollection },
  { key: "articles", model: ArticleModel as unknown as TaggedCollection },
  { key: "learning", model: LearningResourceModel as unknown as TaggedCollection },
  { key: "experiments", model: ExperimentModel as unknown as TaggedCollection },
];

export async function listTagUsage(): Promise<TagUsageEntry[]> {
  await connectDB();
  const usage = new Map<string, TagUsageEntry>();

  for (const { key, model } of TAGGED_MODELS) {
    const rows = (await model.find({}, { tags: 1 }).lean()) as unknown as Array<{
      tags?: string[];
    }>;
    for (const row of rows) {
      for (const tag of new Set(row.tags ?? [])) {
        const entry = usage.get(tag) ?? {
          tag,
          projects: 0,
          articles: 0,
          learning: 0,
          experiments: 0,
          total: 0,
        };
        entry[key] += 1;
        entry.total += 1;
        usage.set(tag, entry);
      }
    }
  }

  return [...usage.values()].sort((a, b) => b.total - a.total || a.tag.localeCompare(b.tag));
}

function normalizeTagValue(raw: unknown, field: string): string {
  if (typeof raw !== "string") {
    throw validationError(`${field} must be a string`);
  }
  const tag = raw.trim().toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(tag) || tag.length > 32) {
    throw validationError(`${field} must be a lowercase slug of at most 32 characters`);
  }
  return tag;
}

/** Rename a tag across every tagged collection (deduplicated per document). */
export async function renameTag(
  rawOld: unknown,
  rawNew: unknown,
): Promise<{ from: string; to: string; documents: number }> {
  const from = normalizeTagValue(rawOld, "Current tag");
  const to = normalizeTagValue(rawNew, "New tag");
  if (from === to) return { from, to, documents: 0 };

  await connectDB();
  let documents = 0;
  for (const { model } of TAGGED_MODELS) {
    const matched = (await model.find({ tags: from }).lean()) as unknown as Array<{
      _id: Types.ObjectId;
      tags?: string[];
    }>;
    for (const doc of matched) {
      const next = Array.from(new Set((doc.tags ?? []).map((tag) => (tag === from ? to : tag))));
      await model.updateOne({ _id: doc._id }, { $set: { tags: next } });
      documents += 1;
    }
  }
  invalidateContent(
    [CACHE_TAGS.projects, CACHE_TAGS.articles, CACHE_TAGS.learning, CACHE_TAGS.experiments],
    ["/", "/projects", "/journal", "/learning", "/lab"],
  );
  return { from, to, documents };
}

/** Remove a tag from every tagged collection. */
export async function deleteTag(rawTag: unknown): Promise<{ tag: string; documents: number }> {
  const tag = normalizeTagValue(rawTag, "Tag");
  await connectDB();
  let documents = 0;
  for (const { model } of TAGGED_MODELS) {
    const result = await model.updateMany({ tags: tag }, { $pull: { tags: tag } });
    documents += result.modifiedCount ?? 0;
  }
  invalidateContent(
    [CACHE_TAGS.projects, CACHE_TAGS.articles, CACHE_TAGS.learning, CACHE_TAGS.experiments],
    ["/", "/projects", "/journal", "/learning", "/lab"],
  );
  return { tag, documents };
}
