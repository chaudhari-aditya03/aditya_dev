import "server-only";
import { connectDB } from "@/lib/db/mongodb";
import { toIsoDateOrNull } from "@/lib/serialization";
import { ExperienceModel } from "@/models/experience";
import { ensureObjectId, notFoundError } from "@/features/shared/service";
import { experienceInputSchema } from "./experience.schema";

export interface ExperienceDTO {
  id: string;
  company: string;
  companyUrl: string | null;
  role: string;
  employmentType: string | null;
  location: string | null;
  startDate: string | null;
  endDate: string | null;
  isCurrent: boolean;
  summary: string | null;
  description: string | null;
  skills: string[];
  achievements: string[];
  order: number;
}

interface ExperienceLean {
  _id: { toString(): string };
  company: string;
  companyUrl?: string | null;
  role: string;
  employmentType?: string | null;
  location?: string | null;
  startDate?: Date | null;
  endDate?: Date | null;
  isCurrent?: boolean;
  summary?: string | null;
  description?: string | null;
  skills?: string[];
  achievements?: string[];
  order?: number;
}

/** Visible professional timeline entries in manual order. */
export async function listVisibleExperience(): Promise<ExperienceDTO[]> {
  await connectDB();

  const docs = (await ExperienceModel.find({ visible: true })
    .sort({ order: 1, startDate: -1, createdAt: -1 })
    .lean()) as unknown as ExperienceLean[];

  return docs.map((doc) => ({
    id: doc._id.toString(),
    company: doc.company,
    companyUrl: doc.companyUrl ?? null,
    role: doc.role,
    employmentType: doc.employmentType ?? null,
    location: doc.location ?? null,
    startDate: toIsoDateOrNull(doc.startDate),
    endDate: toIsoDateOrNull(doc.endDate),
    isCurrent: doc.isCurrent === true,
    summary: doc.summary ?? null,
    description: doc.description ?? null,
    skills: doc.skills ?? [],
    achievements: doc.achievements ?? [],
    order: doc.order ?? 0,
  }));
}

export interface ExperienceAdminDTO extends ExperienceDTO {
  visible: boolean;
}

function toExperienceAdminDTO(doc: ExperienceLean & { visible?: boolean }): ExperienceAdminDTO {
  return {
    id: doc._id.toString(),
    company: doc.company,
    companyUrl: doc.companyUrl ?? null,
    role: doc.role,
    employmentType: doc.employmentType ?? null,
    location: doc.location ?? null,
    startDate: toIsoDateOrNull(doc.startDate),
    endDate: toIsoDateOrNull(doc.endDate),
    isCurrent: doc.isCurrent === true,
    summary: doc.summary ?? null,
    description: doc.description ?? null,
    skills: doc.skills ?? [],
    achievements: doc.achievements ?? [],
    order: doc.order ?? 0,
    visible: doc.visible !== false,
  };
}

/** Admin list including hidden entries. */
export async function listAdminExperience(): Promise<ExperienceAdminDTO[]> {
  await connectDB();
  const docs = (await ExperienceModel.find()
    .sort({ order: 1, startDate: -1, createdAt: -1 })
    .lean()) as unknown as Array<ExperienceLean & { visible?: boolean }>;
  return docs.map(toExperienceAdminDTO);
}

export async function getAdminExperienceById(id: string): Promise<ExperienceAdminDTO | null> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const doc = (await ExperienceModel.findById(objectId).lean()) as unknown as
    (ExperienceLean & { visible?: boolean }) | null;
  return doc ? toExperienceAdminDTO(doc) : null;
}

export async function createExperience(raw: unknown): Promise<ExperienceAdminDTO> {
  const input = experienceInputSchema.parse(raw);
  await connectDB();
  const created = await ExperienceModel.create({
    company: input.company,
    companyUrl: input.companyUrl,
    role: input.role,
    employmentType: input.employmentType,
    location: input.location,
    startDate: input.startDate,
    endDate: input.endDate,
    isCurrent: input.isCurrent,
    summary: input.summary,
    description: input.description,
    skills: input.skills,
    achievements: input.achievements,
    visible: input.visible,
    order: input.order,
  });
  return toExperienceAdminDTO(created as unknown as ExperienceLean & { visible?: boolean });
}

export async function updateExperience(id: string, raw: unknown): Promise<ExperienceAdminDTO> {
  const objectId = ensureObjectId(id);
  const input = experienceInputSchema.parse(raw);
  await connectDB();
  const updated = (await ExperienceModel.findByIdAndUpdate(
    objectId,
    {
      $set: {
        company: input.company,
        companyUrl: input.companyUrl,
        role: input.role,
        employmentType: input.employmentType,
        location: input.location,
        startDate: input.startDate,
        endDate: input.endDate,
        isCurrent: input.isCurrent,
        summary: input.summary,
        description: input.description,
        skills: input.skills,
        achievements: input.achievements,
        visible: input.visible,
        order: input.order,
      },
    },
    { returnDocument: "after", runValidators: true },
  ).lean()) as unknown as (ExperienceLean & { visible?: boolean }) | null;
  if (!updated) throw notFoundError("Experience entry");
  return toExperienceAdminDTO(updated);
}

export async function deleteExperience(id: string): Promise<{ id: string }> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const deleted = await ExperienceModel.findByIdAndDelete(objectId).lean();
  if (!deleted) throw notFoundError("Experience entry");
  return { id };
}
