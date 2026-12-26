import "server-only";
import { Types } from "mongoose";
import { CACHE_TAGS, invalidateContent } from "@/lib/cache";
import { connectDB } from "@/lib/db/mongodb";
import { AppError } from "@/lib/errors";
import { toIsoDate } from "@/lib/serialization";
import { isValidObjectIdHex } from "@/lib/validation/rules";
import { ProjectModel } from "@/models/project";
import { SiteSettingsModel } from "@/models/site-settings";
import type { AVAILABILITY_STATUSES } from "@/config/content";
import { siteSettingsInputSchema } from "./settings.schema";

export interface SiteStatDTO {
  key: string;
  label: string;
  value: number | null;
  prefix: string | null;
  suffix: string | null;
  note: string | null;
  isPlaceholder: boolean;
  visible: boolean;
  order: number;
}

export interface FocusAreaDTO {
  title: string;
  description: string;
  iconKey: string;
  note: string | null;
  visible: boolean;
  order: number;
}

export interface SiteSettingsDTO {
  siteName: string;
  tagline: string;
  defaultSeo: { title: string; description: string; ogImageUrl: string | null };
  availability: {
    status: (typeof AVAILABILITY_STATUSES)[number];
    label: string;
    note: string | null;
    acceptingCollaborations: boolean;
    updatedAt: string;
  };
  hero: {
    statusLine: string;
    headingLines: string[];
    intro: string;
    primaryCta: { label: string; href: string };
    secondaryCta: { label: string; href: string };
  };
  liveStatus: {
    workStatus: string;
    currentFocus: string;
    exploring: string[];
    latestProjectId: string | null;
    updatedAt: string;
  };
  stats: SiteStatDTO[];
  focusAreas: FocusAreaDTO[];
  collaborationCta: {
    heading: string;
    body: string;
    primaryLabel: string;
    secondaryLabel: string;
  };
  contactIntro: string;
  footerNote: string;
  updatedAt: string;
}

interface SiteSettingsLean {
  siteName?: string;
  tagline?: string;
  defaultSeo: { title: string; description: string; ogImageUrl?: string | null };
  availability: {
    status: (typeof AVAILABILITY_STATUSES)[number];
    label: string;
    note?: string | null;
    acceptingCollaborations: boolean;
    updatedAt?: Date;
  };
  hero: {
    statusLine: string;
    headingLines: string[];
    intro: string;
    primaryCta: { label: string; href: string };
    secondaryCta: { label: string; href: string };
  };
  liveStatus: {
    workStatus: string;
    currentFocus: string;
    exploring?: string[];
    latestProjectId?: { toString(): string } | null;
    updatedAt?: Date;
  };
  stats?: Array<{
    key: string;
    label: string;
    value?: number | null;
    prefix?: string | null;
    suffix?: string | null;
    note?: string | null;
    isPlaceholder?: boolean;
    visible?: boolean;
    order?: number;
  }>;
  focusAreas?: Array<{
    title: string;
    description: string;
    iconKey: string;
    note?: string | null;
    visible?: boolean;
    order?: number;
  }>;
  collaborationCta: {
    heading: string;
    body: string;
    primaryLabel: string;
    secondaryLabel: string;
  };
  contactIntro?: string;
  footerNote?: string;
  updatedAt?: Date;
}

export interface GetSiteSettingsOptions {
  /** Admin views pass true to include hidden stats/focus areas. */
  includeHidden?: boolean;
}

function toSiteSettingsDTO(doc: SiteSettingsLean, includeHidden: boolean): SiteSettingsDTO {
  const stats = (doc.stats ?? [])
    .filter((stat) => includeHidden || stat.visible !== false)
    .map((stat, index) => ({ stat, index }))
    .sort(
      (a, b) =>
        (a.stat.order ?? 0) - (b.stat.order ?? 0) ||
        a.index - b.index ||
        a.stat.key.localeCompare(b.stat.key),
    )
    .map(({ stat }) => ({
      key: stat.key,
      label: stat.label,
      value: stat.value ?? null,
      prefix: stat.prefix ?? null,
      suffix: stat.suffix ?? null,
      note: stat.note ?? null,
      isPlaceholder: stat.isPlaceholder === true,
      visible: stat.visible !== false,
      order: stat.order ?? 0,
    }));

  const focusAreas = (doc.focusAreas ?? [])
    .filter((area) => includeHidden || area.visible !== false)
    .map((area, index) => ({ area, index }))
    .sort(
      (a, b) =>
        (a.area.order ?? 0) - (b.area.order ?? 0) ||
        a.index - b.index ||
        a.area.title.localeCompare(b.area.title),
    )
    .map(({ area }) => ({
      title: area.title,
      description: area.description,
      iconKey: area.iconKey,
      note: area.note ?? null,
      visible: area.visible !== false,
      order: area.order ?? 0,
    }));

  return {
    siteName: doc.siteName ?? "ADITYA.DEV",
    tagline: doc.tagline ?? "",
    defaultSeo: {
      title: doc.defaultSeo.title,
      description: doc.defaultSeo.description,
      ogImageUrl: doc.defaultSeo.ogImageUrl ?? null,
    },
    availability: {
      status: doc.availability.status,
      label: doc.availability.label,
      note: doc.availability.note ?? null,
      acceptingCollaborations: doc.availability.acceptingCollaborations,
      updatedAt: toIsoDate(doc.availability.updatedAt ?? doc.updatedAt ?? new Date(0)),
    },
    hero: {
      statusLine: doc.hero.statusLine,
      headingLines: [...doc.hero.headingLines],
      intro: doc.hero.intro,
      primaryCta: { ...doc.hero.primaryCta },
      secondaryCta: { ...doc.hero.secondaryCta },
    },
    liveStatus: {
      workStatus: doc.liveStatus.workStatus,
      currentFocus: doc.liveStatus.currentFocus,
      exploring: [...(doc.liveStatus.exploring ?? [])],
      latestProjectId: doc.liveStatus.latestProjectId
        ? doc.liveStatus.latestProjectId.toString()
        : null,
      updatedAt: toIsoDate(doc.liveStatus.updatedAt ?? doc.updatedAt ?? new Date(0)),
    },
    stats,
    focusAreas,
    collaborationCta: { ...doc.collaborationCta },
    contactIntro: doc.contactIntro ?? "",
    footerNote: doc.footerNote ?? "",
    updatedAt: toIsoDate(doc.updatedAt ?? new Date(0)),
  };
}

/**
 * Read site settings as a public DTO.
 * `notificationEmail` is intentionally omitted from the DTO shape.
 */
export async function getSiteSettings(
  options: GetSiteSettingsOptions = {},
): Promise<SiteSettingsDTO | null> {
  await connectDB();

  const doc = (await SiteSettingsModel.findOne({
    key: "main",
  }).lean()) as unknown as SiteSettingsLean | null;
  return doc ? toSiteSettingsDTO(doc, options.includeHidden === true) : null;
}

/**
 * Admin update of the SiteSettings singleton.
 * `liveStatus.latestProjectId` must reference an existing published project
 * (or be null); `notificationEmail` only accepts email/null.
 */
export async function updateSiteSettings(raw: unknown): Promise<SiteSettingsDTO> {
  const input = siteSettingsInputSchema.parse(raw);
  await connectDB();

  const latestProjectId = input.liveStatus.latestProjectId ?? null;
  if (latestProjectId !== null) {
    if (!isValidObjectIdHex(latestProjectId)) {
      throw new AppError("Latest project reference is invalid.", {
        code: "INVALID_REFERENCE",
        status: 400,
      });
    }
    const project = await ProjectModel.exists({
      _id: new Types.ObjectId(latestProjectId),
      status: "published",
    });
    if (!project) {
      throw new AppError("Latest project must be an existing published project.", {
        code: "INVALID_REFERENCE",
        status: 400,
      });
    }
  }

  const now = new Date();
  const updated = (await SiteSettingsModel.findOneAndUpdate(
    { key: "main" },
    {
      $set: {
        siteName: input.siteName,
        tagline: input.tagline,
        defaultSeo: {
          title: input.defaultSeo.title,
          description: input.defaultSeo.description,
          ...(input.defaultSeo.ogImageUrl ? { ogImageUrl: input.defaultSeo.ogImageUrl } : {}),
        },
        availability: {
          status: input.availability.status,
          label: input.availability.label,
          ...(input.availability.note ? { note: input.availability.note } : {}),
          acceptingCollaborations: input.availability.acceptingCollaborations,
          updatedAt: now,
        },
        hero: input.hero,
        liveStatus: {
          workStatus: input.liveStatus.workStatus,
          currentFocus: input.liveStatus.currentFocus,
          exploring: input.liveStatus.exploring,
          latestProjectId: latestProjectId ? new Types.ObjectId(latestProjectId) : null,
          updatedAt: now,
        },
        stats: input.stats,
        focusAreas: input.focusAreas,
        collaborationCta: input.collaborationCta,
        contactIntro: input.contactIntro,
        footerNote: input.footerNote,
        notificationEmail: input.notificationEmail,
      },
    },
    { returnDocument: "after", runValidators: true, upsert: true, setDefaultsOnInsert: true },
  ).lean()) as unknown as SiteSettingsLean | null;

  invalidateContent([CACHE_TAGS.settings], ["/", "/about", "/contact", "/collaborate"]);
  if (!updated) throw new Error("Site settings update failed");
  return toSiteSettingsDTO(updated, true);
}
