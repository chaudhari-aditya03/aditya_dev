import "server-only";
import { CACHE_TAGS, invalidateContent } from "@/lib/cache";
import { connectDB } from "@/lib/db/mongodb";
import { toIsoDate, toIsoDateOrNull } from "@/lib/serialization";
import { ProfileModel } from "@/models/profile";
import { profileInputSchema } from "./profile.schema";

export interface ProfileDTO {
  fullName: string;
  headline: string;
  role: string;
  company: { name: string; url: string | null };
  shortBio: string;
  publicEmail: string | null;
  location: string | null;
  avatarUrl: string | null;
  resume: { url: string | null; label: string; updatedAt: string | null };
  story: string;
  journeyIntro: string | null;
  pullQuote: string | null;
  beliefs: string[];
  philosophy: { title: string; body: string }[];
  goals: string[];
  interests: string[];
  updatedAt: string;
}

interface ProfileLean {
  fullName: string;
  headline: string;
  role: string;
  company: { name: string; url?: string | null };
  shortBio: string;
  publicEmail?: string | null;
  location?: string | null;
  avatarUrl?: string | null;
  resume?: { url?: string | null; label?: string; updatedAt?: Date | null };
  story: string;
  journeyIntro?: string | null;
  pullQuote?: string | null;
  beliefs?: string[];
  philosophy?: { title: string; body: string }[];
  goals?: string[];
  interests?: string[];
  updatedAt?: Date;
}

function toProfileDTO(doc: ProfileLean): ProfileDTO {
  return {
    fullName: doc.fullName,
    headline: doc.headline,
    role: doc.role,
    company: { name: doc.company.name, url: doc.company.url ?? null },
    shortBio: doc.shortBio,
    publicEmail: doc.publicEmail ?? null,
    location: doc.location ?? null,
    avatarUrl: doc.avatarUrl ?? null,
    resume: {
      url: doc.resume?.url ?? null,
      label: doc.resume?.label ?? "Download résumé",
      updatedAt: toIsoDateOrNull(doc.resume?.updatedAt),
    },
    story: doc.story,
    journeyIntro: doc.journeyIntro ?? null,
    pullQuote: doc.pullQuote ?? null,
    beliefs: doc.beliefs ?? [],
    philosophy: (doc.philosophy ?? []).map((item) => ({ title: item.title, body: item.body })),
    goals: doc.goals ?? [],
    interests: doc.interests ?? [],
    updatedAt: toIsoDate(doc.updatedAt ?? new Date(0)),
  };
}

/** Read the singleton profile and map it to a public DTO (no `needsReview`). */
export async function getProfile(): Promise<ProfileDTO | null> {
  await connectDB();

  const doc = (await ProfileModel.findOne({ key: "main" }).lean()) as unknown as ProfileLean | null;
  return doc ? toProfileDTO(doc) : null;
}

/**
 * Admin update of the Profile singleton.
 * Zod schema validates every field before any write; `resume.updatedAt`
 * changes only when the résumé URL actually changes.
 */
export async function updateProfile(raw: unknown): Promise<ProfileDTO> {
  const input = profileInputSchema.parse(raw);
  await connectDB();

  const existing = (await ProfileModel.findOne({ key: "main" })
    .select("resume")
    .lean()) as unknown as { resume?: { url?: string | null; updatedAt?: Date | null } } | null;
  const previousUrl = existing?.resume?.url ?? null;
  const resumeChanged = previousUrl !== input.resume.url;
  const now = new Date();

  const updated = (await ProfileModel.findOneAndUpdate(
    { key: "main" },
    {
      $set: {
        fullName: input.fullName,
        headline: input.headline,
        role: input.role,
        company: { name: input.company.name, url: input.company.url ?? null },
        shortBio: input.shortBio,
        publicEmail: input.publicEmail,
        location: input.location,
        avatarUrl: input.avatarUrl,
        resume: {
          url: input.resume.url,
          label: input.resume.label,
          updatedAt: input.resume.url
            ? resumeChanged
              ? now
              : (existing?.resume?.updatedAt ?? now)
            : null,
        },
        story: input.story,
        journeyIntro: input.journeyIntro,
        pullQuote: input.pullQuote,
        beliefs: input.beliefs,
        philosophy: input.philosophy,
        goals: input.goals,
        interests: input.interests,
      },
    },
    { returnDocument: "after", runValidators: true, upsert: true, setDefaultsOnInsert: true },
  ).lean()) as unknown as ProfileLean | null;

  invalidateContent([CACHE_TAGS.profile, CACHE_TAGS.settings], ["/", "/about", "/contact"]);
  if (!updated) throw new Error("Profile update failed");
  return toProfileDTO(updated);
}
