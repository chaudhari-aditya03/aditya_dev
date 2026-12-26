"use server";

import type { AuditAction } from "@/models/admin-audit-log";
import { runAdminMutation, type AdminActionState } from "@/features/admin/mutation";
import {
  bool,
  imageFrom,
  jsonRows,
  lines,
  num,
  optStr,
  seoFrom,
  statusFrom,
  str,
} from "@/features/admin/form-data";
import {
  createProject,
  deleteProject,
  getAdminProjectById,
  updateProject,
} from "@/features/projects/project.service";
import {
  createArticle,
  deleteArticle,
  getAdminArticleById,
  updateArticle,
} from "@/features/articles/article.service";
import {
  createLearningResource,
  deleteLearningResource,
  getAdminLearningResourceById,
  updateLearningResource,
} from "@/features/learning/learning.service";
import {
  createExperiment,
  deleteExperiment,
  getAdminExperimentById,
  updateExperiment,
} from "@/features/experiments/experiment.service";

/** DTO seo (nullable fields) → schema input (absent optionals). */
function seoInput(seo: {
  title?: string | null;
  description?: string | null;
  ogImageUrl?: string | null;
  noIndex?: boolean;
}) {
  return {
    title: seo.title ?? undefined,
    description: seo.description ?? undefined,
    ogImageUrl: seo.ogImageUrl ?? undefined,
    noIndex: seo.noIndex === true,
  };
}

function verbFor(status: string): AuditAction {
  return status === "published" ? "publish" : status === "archived" ? "delete" : "update";
}

const PROJECT_PATHS = ["/admin/projects", "/projects", "/"] as const;
const ARTICLE_PATHS = ["/admin/articles", "/journal", "/"] as const;
const LEARNING_PATHS = ["/admin/learning", "/learning"] as const;
const EXPERIMENT_PATHS = ["/admin/experiments", "/lab", "/"] as const;

/* ------------------------------------------------------------------ */
/* Projects                                                            */
/* ------------------------------------------------------------------ */

function projectInputFromForm(formData: FormData) {
  const gallery = jsonRows<{ url: string; alt: string; caption: string; placeholder: string }>(
    formData,
    "gallery",
  )
    .filter((row) => row.url)
    .map((row) => ({
      url: row.url,
      alt: row.alt,
      caption: row.caption || undefined,
      isPlaceholder:
        row.placeholder.toLowerCase() === "yes" || row.placeholder.toLowerCase() === "true",
      width: 1200,
      height: 750,
    }));
  const decisions = jsonRows<{ title: string; body: string }>(formData, "decisions").filter(
    (row) => row.title && row.body,
  );
  const features = jsonRows<{ title: string; description: string }>(formData, "features").filter(
    (row) => row.title && row.description,
  );
  const challenges = jsonRows<{ title: string; description: string; resolution: string }>(
    formData,
    "challenges",
  )
    .filter((row) => row.title && row.description)
    .map((row) => ({
      title: row.title,
      description: row.description,
      resolution: row.resolution || undefined,
    }));

  return {
    title: str(formData, "title"),
    slug: str(formData, "slug"),
    summary: str(formData, "summary"),
    categorySlug: str(formData, "categorySlug"),
    tags: lines(formData, "tags"),
    techStack: lines(formData, "techStack"),
    thumbnail: imageFrom(formData, "thumbnail"),
    gallery,
    stage: str(formData, "stage") || "in-progress",
    stageNote: optStr(formData, "stageNote"),
    role: optStr(formData, "role"),
    year: optStr(formData, "year"),
    overview: str(formData, "overview"),
    problem: optStr(formData, "problem"),
    solution: optStr(formData, "solution"),
    architecture: {
      summary: optStr(formData, "architectureSummary"),
      diagram: imageFrom(formData, "architectureDiagram"),
      decisions,
    },
    features,
    challenges,
    links: {
      github: optStr(formData, "github"),
      live: optStr(formData, "liveUrl"),
      repoNote: optStr(formData, "repoNote") ?? undefined,
      liveNote: optStr(formData, "liveNote") ?? undefined,
    },
    sanitizedNotice: optStr(formData, "sanitizedNotice"),
    featured: bool(formData, "featured"),
    order: num(formData, "order"),
    status: statusFrom(formData),
    isSample: bool(formData, "isSample"),
    needsReview: bool(formData, "needsReview"),
    seo: seoFrom(formData),
  };
}

export async function saveProject(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState<{ id: string }>> {
  const id = str(formData, "id");
  const input = projectInputFromForm(formData);
  const status = input.status;
  return runAdminMutation(
    {
      resource: "project",
      verb: id ? verbFor(status) : "create",
      resourceId: id || input.slug,
      summary: id
        ? `Updated project "${input.title}" (${input.slug})`
        : `Created project "${input.title}" (${input.slug})`,
      revalidatePaths: [...PROJECT_PATHS],
    },
    async () => {
      const saved = id ? await updateProject(id, input) : await createProject(input);
      return { id: saved.id };
    },
  );
}

export async function deleteProjectAction(id: string): Promise<AdminActionState> {
  return runAdminMutation(
    {
      resource: "project",
      verb: "delete",
      resourceId: id,
      summary: `Deleted project ${id}`,
      revalidatePaths: [...PROJECT_PATHS],
    },
    async () => {
      await deleteProject(id);
      return { id };
    },
  );
}

export async function setProjectStatus(id: string, status: string): Promise<AdminActionState> {
  return runAdminMutation(
    {
      resource: "project",
      verb: verbFor(status),
      resourceId: id,
      summary: `Set project ${id} status to ${status}`,
      revalidatePaths: [...PROJECT_PATHS],
    },
    async () => {
      const current = await getAdminProjectById(id);
      if (!current) throw new Error("Project not found");
      await updateProject(id, {
        title: current.title,
        slug: current.slug,
        summary: current.summary,
        categorySlug: current.categorySlug,
        tags: current.tags,
        techStack: current.techStack,
        thumbnail: current.thumbnail,
        gallery: current.gallery.map((image) => ({
          url: image.url,
          alt: image.alt,
          caption: image.caption ?? undefined,
          isPlaceholder: image.isPlaceholder,
          width: image.width,
          height: image.height,
        })),
        stage: current.stage,
        stageNote: current.stageNote ?? undefined,
        role: current.role ?? undefined,
        year: current.year ?? undefined,
        overview: current.overview,
        problem: current.problem ?? undefined,
        solution: current.solution ?? undefined,
        architecture: current.architecture,
        features: current.features,
        challenges: current.challenges,
        links: {
          github: current.links.github,
          live: current.links.live,
          repoNote: current.links.repoNote ?? undefined,
          liveNote: current.links.liveNote ?? undefined,
        },
        sanitizedNotice: current.sanitizedNotice ?? undefined,
        featured: current.featured,
        order: current.order,
        status,
        isSample: current.isSample,
        needsReview: current.needsReview,
        seo: seoInput(current.seo),
      });
      return { id, status };
    },
  );
}

/* ------------------------------------------------------------------ */
/* Articles                                                            */
/* ------------------------------------------------------------------ */

function articleInputFromForm(formData: FormData) {
  return {
    title: str(formData, "title"),
    slug: str(formData, "slug"),
    excerpt: str(formData, "excerpt"),
    categorySlug: str(formData, "categorySlug"),
    tags: lines(formData, "tags"),
    coverImage: imageFrom(formData, "cover"),
    content: str(formData, "content"),
    featured: bool(formData, "featured"),
    status: statusFrom(formData),
    isSample: bool(formData, "isSample"),
    needsReview: bool(formData, "needsReview"),
    seo: seoFrom(formData),
  };
}

export async function saveArticle(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState<{ id: string }>> {
  const id = str(formData, "id");
  const input = articleInputFromForm(formData);
  const status = input.status;
  return runAdminMutation(
    {
      resource: "article",
      verb: id ? verbFor(status) : "create",
      resourceId: id || input.slug,
      summary: id ? `Updated article "${input.title}"` : `Created article "${input.title}"`,
      revalidatePaths: [...ARTICLE_PATHS],
    },
    async () => {
      const saved = id ? await updateArticle(id, input) : await createArticle(input);
      return { id: saved.id };
    },
  );
}

export async function deleteArticleAction(id: string): Promise<AdminActionState> {
  return runAdminMutation(
    {
      resource: "article",
      verb: "delete",
      resourceId: id,
      summary: `Deleted article ${id}`,
      revalidatePaths: [...ARTICLE_PATHS],
    },
    async () => {
      await deleteArticle(id);
      return { id };
    },
  );
}

export async function setArticleStatus(id: string, status: string): Promise<AdminActionState> {
  return runAdminMutation(
    {
      resource: "article",
      verb: verbFor(status),
      resourceId: id,
      summary: `Set article ${id} status to ${status}`,
      revalidatePaths: [...ARTICLE_PATHS],
    },
    async () => {
      const current = await getAdminArticleById(id);
      if (!current) throw new Error("Article not found");
      await updateArticle(id, {
        title: current.title,
        slug: current.slug,
        excerpt: current.excerpt,
        categorySlug: current.categorySlug,
        tags: current.tags,
        coverImage: current.coverImage,
        content: current.content,
        featured: current.featured,
        status,
        isSample: current.isSample,
        needsReview: current.needsReview,
        seo: seoInput(current.seo),
      });
      return { id, status };
    },
  );
}

/* ------------------------------------------------------------------ */
/* Learning resources                                                  */
/* ------------------------------------------------------------------ */

function learningInputFromForm(formData: FormData) {
  const roadmapSteps = jsonRows<{ title: string; description: string; resourceSlugs: string }>(
    formData,
    "roadmapSteps",
  )
    .filter((row) => row.title && row.description)
    .map((row) => ({
      title: row.title,
      description: row.description,
      resourceSlugs: row.resourceSlugs
        ? row.resourceSlugs
            .split(",")
            .map((slug) => slug.trim())
            .filter(Boolean)
        : undefined,
    }));
  const externalReferences = jsonRows<{ title: string; url: string }>(
    formData,
    "externalReferences",
  ).filter((row) => row.title && row.url);

  return {
    title: str(formData, "title"),
    slug: str(formData, "slug"),
    kind: str(formData, "kind") || "note",
    categorySlug: str(formData, "categorySlug"),
    difficulty: str(formData, "difficulty") || "beginner",
    summary: str(formData, "summary"),
    content: str(formData, "content"),
    roadmapSteps,
    externalReferences,
    tags: lines(formData, "tags"),
    featured: bool(formData, "featured"),
    status: statusFrom(formData),
    isSample: bool(formData, "isSample"),
    needsReview: bool(formData, "needsReview"),
    seo: seoFrom(formData),
  };
}

export async function saveLearning(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState<{ id: string }>> {
  const id = str(formData, "id");
  const input = learningInputFromForm(formData);
  const status = input.status;
  return runAdminMutation(
    {
      resource: "learning",
      verb: id ? verbFor(status) : "create",
      resourceId: id || input.slug,
      summary: id
        ? `Updated learning resource "${input.title}"`
        : `Created learning resource "${input.title}"`,
      revalidatePaths: [...LEARNING_PATHS],
    },
    async () => {
      const saved = id
        ? await updateLearningResource(id, input)
        : await createLearningResource(input);
      return { id: saved.id };
    },
  );
}

export async function deleteLearningAction(id: string): Promise<AdminActionState> {
  return runAdminMutation(
    {
      resource: "learning",
      verb: "delete",
      resourceId: id,
      summary: `Deleted learning resource ${id}`,
      revalidatePaths: [...LEARNING_PATHS],
    },
    async () => {
      await deleteLearningResource(id);
      return { id };
    },
  );
}

export async function setLearningStatus(id: string, status: string): Promise<AdminActionState> {
  return runAdminMutation(
    {
      resource: "learning",
      verb: verbFor(status),
      resourceId: id,
      summary: `Set learning resource ${id} status to ${status}`,
      revalidatePaths: [...LEARNING_PATHS],
    },
    async () => {
      const current = await getAdminLearningResourceById(id);
      if (!current) throw new Error("Learning resource not found");
      await updateLearningResource(id, {
        title: current.title,
        slug: current.slug,
        kind: current.kind,
        categorySlug: current.categorySlug,
        difficulty: current.difficulty,
        summary: current.summary,
        content: current.content,
        roadmapSteps: current.roadmapSteps,
        externalReferences: current.externalReferences,
        tags: current.tags,
        featured: current.featured,
        status,
        isSample: current.isSample,
        needsReview: current.needsReview,
        seo: seoInput(current.seo),
      });
      return { id, status };
    },
  );
}

/* ------------------------------------------------------------------ */
/* Experiments                                                         */
/* ------------------------------------------------------------------ */

function experimentInputFromForm(formData: FormData) {
  const demoKey = str(formData, "demoKey");
  return {
    title: str(formData, "title"),
    slug: str(formData, "slug"),
    summary: str(formData, "summary"),
    categorySlug: str(formData, "categorySlug"),
    tags: lines(formData, "tags"),
    techStack: lines(formData, "techStack"),
    thumbnail: imageFrom(formData, "thumbnail"),
    description: str(formData, "description"),
    demoKey: demoKey === "" ? null : demoKey,
    externalDemoUrl: optStr(formData, "externalDemoUrl"),
    repoUrl: optStr(formData, "repoUrl"),
    featured: bool(formData, "featured"),
    order: num(formData, "order"),
    status: statusFrom(formData),
    isSample: bool(formData, "isSample"),
    needsReview: bool(formData, "needsReview"),
    seo: seoFrom(formData),
  };
}

export async function saveExperiment(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState<{ id: string }>> {
  const id = str(formData, "id");
  const input = experimentInputFromForm(formData);
  const status = input.status;
  return runAdminMutation(
    {
      resource: "experiment",
      verb: id ? verbFor(status) : "create",
      resourceId: id || input.slug,
      summary: id ? `Updated experiment "${input.title}"` : `Created experiment "${input.title}"`,
      revalidatePaths: [...EXPERIMENT_PATHS],
    },
    async () => {
      const saved = id ? await updateExperiment(id, input) : await createExperiment(input);
      return { id: saved.id };
    },
  );
}

export async function deleteExperimentAction(id: string): Promise<AdminActionState> {
  return runAdminMutation(
    {
      resource: "experiment",
      verb: "delete",
      resourceId: id,
      summary: `Deleted experiment ${id}`,
      revalidatePaths: [...EXPERIMENT_PATHS],
    },
    async () => {
      await deleteExperiment(id);
      return { id };
    },
  );
}

export async function setExperimentStatus(id: string, status: string): Promise<AdminActionState> {
  return runAdminMutation(
    {
      resource: "experiment",
      verb: verbFor(status),
      resourceId: id,
      summary: `Set experiment ${id} status to ${status}`,
      revalidatePaths: [...EXPERIMENT_PATHS],
    },
    async () => {
      const current = await getAdminExperimentById(id);
      if (!current) throw new Error("Experiment not found");
      await updateExperiment(id, {
        title: current.title,
        slug: current.slug,
        summary: current.summary,
        categorySlug: current.categorySlug,
        tags: current.tags,
        techStack: current.techStack,
        thumbnail: current.thumbnail,
        description: current.description,
        demoKey: current.demoKey,
        externalDemoUrl: current.externalDemoUrl,
        repoUrl: current.repoUrl,
        featured: current.featured,
        order: current.order,
        status,
        isSample: current.isSample,
        needsReview: current.needsReview,
        seo: seoInput(current.seo),
      });
      return { id, status };
    },
  );
}
