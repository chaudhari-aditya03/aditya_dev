import { connectDB, syncAllIndexes } from "../../src/lib/db/mongodb";
import {
  ActivityModel,
  ArticleModel,
  CategoryModel,
  CollaborationOpportunityModel,
  EducationModel,
  ExperienceModel,
  ExperimentModel,
  LearningResourceModel,
  ProfileModel,
  ProjectModel,
  SiteSettingsModel,
  SkillModel,
  SocialLinkModel,
} from "../../src/models";
import { SEED_ACTIVITIES } from "./data/activities";
import { SEED_ARTICLES } from "./data/articles";
import { SEED_CATEGORIES } from "./data/categories";
import { SEED_OPPORTUNITIES } from "./data/collaboration";
import { SEED_EDUCATION, SEED_EXPERIENCE, SEED_SKILLS, SEED_SOCIAL_LINKS } from "./data/core";
import { SEED_EXPERIMENTS } from "./data/experiments";
import { SEED_LEARNING_RESOURCES } from "./data/learning";
import { SEED_PROFILE, SEED_SITE_SETTINGS } from "./data/profile-settings";
import { SEED_PROJECTS } from "./data/projects";

/**
 * Idempotent seed runner.
 *
 * Every document is upserted with `$setOnInsert` keyed by `seedKey` (or `key`
 * for singletons). Existing documents are never modified, so owner edits are
 * preserved. Missing seeded documents are restored on rerun. No admin users,
 * sessions, requests, messages, or media assets are seeded.
 */

export const SEED_GROUPS = [
  "categories",
  "profile",
  "settings",
  "social",
  "skills",
  "experience",
  "education",
  "projects",
  "activities",
  "articles",
  "learning",
  "experiments",
  "collaboration",
] as const;

export type SeedGroupName = (typeof SEED_GROUPS)[number];

export interface SeedCollectionSummary {
  inserted: number;
  skipped: number;
}

export interface SeedSummary {
  inserted: number;
  skipped: number;
  collections: Record<string, SeedCollectionSummary>;
  durationMs: number;
  groups: SeedGroupName[];
  latestProjectLinked: boolean;
}

interface SeedableModel {
  updateOne(
    filter: Record<string, unknown>,
    update: Record<string, unknown>,
    options: { upsert: boolean },
  ): Promise<{ upsertedCount?: number }>;
}

interface SeedTask {
  /** Mongo collection name used in the summary. */
  collection: string;
  model: SeedableModel;
  docs: Record<string, unknown>[];
  keyField: "seedKey" | "key";
}

interface SeedGroup {
  name: SeedGroupName;
  tasks: SeedTask[];
}

const GROUPS: SeedGroup[] = [
  {
    name: "categories",
    tasks: [
      {
        collection: "categories",
        model: CategoryModel as unknown as SeedableModel,
        docs: SEED_CATEGORIES,
        keyField: "seedKey",
      },
    ],
  },
  {
    name: "profile",
    tasks: [
      {
        collection: "profiles",
        model: ProfileModel as unknown as SeedableModel,
        docs: [SEED_PROFILE],
        keyField: "key",
      },
    ],
  },
  {
    name: "settings",
    tasks: [
      {
        collection: "sitesettings",
        model: SiteSettingsModel as unknown as SeedableModel,
        docs: [SEED_SITE_SETTINGS],
        keyField: "key",
      },
    ],
  },
  {
    name: "social",
    tasks: [
      {
        collection: "sociallinks",
        model: SocialLinkModel as unknown as SeedableModel,
        docs: SEED_SOCIAL_LINKS,
        keyField: "seedKey",
      },
    ],
  },
  {
    name: "skills",
    tasks: [
      {
        collection: "skills",
        model: SkillModel as unknown as SeedableModel,
        docs: SEED_SKILLS,
        keyField: "seedKey",
      },
    ],
  },
  {
    name: "experience",
    tasks: [
      {
        collection: "experiences",
        model: ExperienceModel as unknown as SeedableModel,
        docs: SEED_EXPERIENCE,
        keyField: "seedKey",
      },
    ],
  },
  {
    name: "education",
    tasks: [
      {
        collection: "educations",
        model: EducationModel as unknown as SeedableModel,
        docs: SEED_EDUCATION,
        keyField: "seedKey",
      },
    ],
  },
  {
    name: "projects",
    tasks: [
      {
        collection: "projects",
        model: ProjectModel as unknown as SeedableModel,
        docs: SEED_PROJECTS,
        keyField: "seedKey",
      },
    ],
  },
  {
    name: "activities",
    tasks: [
      {
        collection: "activities",
        model: ActivityModel as unknown as SeedableModel,
        docs: SEED_ACTIVITIES,
        keyField: "seedKey",
      },
    ],
  },
  {
    name: "articles",
    tasks: [
      {
        collection: "articles",
        model: ArticleModel as unknown as SeedableModel,
        docs: SEED_ARTICLES,
        keyField: "seedKey",
      },
    ],
  },
  {
    name: "learning",
    tasks: [
      {
        collection: "learningresources",
        model: LearningResourceModel as unknown as SeedableModel,
        docs: SEED_LEARNING_RESOURCES,
        keyField: "seedKey",
      },
    ],
  },
  {
    name: "experiments",
    tasks: [
      {
        collection: "experiments",
        model: ExperimentModel as unknown as SeedableModel,
        docs: SEED_EXPERIMENTS,
        keyField: "seedKey",
      },
    ],
  },
  {
    name: "collaboration",
    tasks: [
      {
        collection: "collaborationopportunities",
        model: CollaborationOpportunityModel as unknown as SeedableModel,
        docs: SEED_OPPORTUNITIES,
        keyField: "seedKey",
      },
    ],
  },
];

export interface RunSeedOptions {
  /** Subset of groups to seed. Empty/undefined seeds everything in order. */
  only?: readonly string[];
}

export function parseSeedGroups(only: readonly string[] | undefined): SeedGroupName[] {
  if (!only || only.length === 0) return [...SEED_GROUPS];
  const requested = only
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter(Boolean);
  if (requested.length === 0) return [...SEED_GROUPS];
  const valid = new Set<string>(SEED_GROUPS);
  const invalid = requested.filter((name) => !valid.has(name));
  if (invalid.length > 0) {
    throw new Error(
      `Unknown seed group(s): ${invalid.join(", ")}. Valid groups: ${SEED_GROUPS.join(", ")}`,
    );
  }
  return SEED_GROUPS.filter((name) => requested.includes(name));
}

/** Refuse to seed a production database unless explicitly opted in. */
export function assertSeedAllowed(env: Record<string, string | undefined> = process.env): void {
  if (env.NODE_ENV === "production" && env.ALLOW_PRODUCTION_SEED !== "true") {
    throw new Error(
      "Refusing to seed with NODE_ENV=production. Set ALLOW_PRODUCTION_SEED=true only when you intentionally want to seed the production database.",
    );
  }
}

export function parseSeedArgs(argv: readonly string[]): { only?: string[] } {
  const only: string[] = [];
  for (const arg of argv) {
    // npm forwards a bare `--` separator on some versions; ignore it.
    if (arg === "--") continue;
    if (arg.startsWith("--only=")) {
      const value = arg.slice("--only=".length).trim();
      if (!value) {
        throw new Error("--only requires at least one group name (for example --only=projects).");
      }
      only.push(value);
      continue;
    }
    throw new Error(
      `Unknown seed argument "${arg}". Supported: --only=<group>[,<group>] (valid groups: ${SEED_GROUPS.join(", ")}).`,
    );
  }
  return only.length > 0 ? { only } : {};
}

function withoutCreatedAt(doc: Record<string, unknown>): Record<string, unknown> {
  // Let Mongoose timestamps set createdAt on insert; avoids conflicting $setOnInsert keys.
  const { createdAt: _createdAt, ...rest } = doc;
  void _createdAt;
  return rest;
}

async function upsertDoc(
  task: SeedTask,
  doc: Record<string, unknown>,
): Promise<"inserted" | "skipped"> {
  const insertDoc = withoutCreatedAt(doc);
  const keyValue = insertDoc[task.keyField];
  const filter = task.keyField === "key" ? { key: keyValue } : { seedKey: keyValue };
  const result = await task.model.updateOne(filter, { $setOnInsert: insertDoc }, { upsert: true });
  return (result.upsertedCount ?? 0) > 0 ? "inserted" : "skipped";
}

export async function runSeed(options: RunSeedOptions = {}): Promise<SeedSummary> {
  const selected = parseSeedGroups(options.only);
  const startedAt = performance.now();

  await connectDB();
  // Indexes first so unique constraints (slug, seedKey, key) are active during upserts.
  await syncAllIndexes();

  const collections: Record<string, SeedCollectionSummary> = {};
  let inserted = 0;
  let skipped = 0;

  for (const groupName of selected) {
    const group = GROUPS.find((item) => item.name === groupName);
    if (!group) continue;

    for (const task of group.tasks) {
      const counts = (collections[task.collection] ??= { inserted: 0, skipped: 0 });
      for (const doc of task.docs) {
        const outcome = await upsertDoc(task, doc);
        if (outcome === "inserted") {
          counts.inserted += 1;
          inserted += 1;
        } else {
          counts.skipped += 1;
          skipped += 1;
        }
      }
    }
  }

  // Follow-up: link the newest seeded project as the live-status project only
  // when settings is still unset. Never overwrites an existing reference.
  let latestProjectLinked = false;
  if (selected.includes("projects") && selected.includes("settings")) {
    const project = (await ProjectModel.findOne({ seedKey: "project:ecomax-ecare-crm" })
      .select("_id")
      .lean()) as { _id: unknown } | null;
    if (project?._id) {
      const result = await SiteSettingsModel.updateOne(
        { key: "main", "liveStatus.latestProjectId": null },
        { $set: { "liveStatus.latestProjectId": project._id } },
      );
      latestProjectLinked = (result.modifiedCount ?? 0) > 0;
    }
  }

  return {
    inserted,
    skipped,
    collections,
    durationMs: Math.round(performance.now() - startedAt),
    groups: selected,
    latestProjectLinked,
  };
}
