import "server-only";
import { connectDB } from "@/lib/db/mongodb";
import { toIsoDateOrNull } from "@/lib/serialization";
import { EducationModel } from "@/models/education";
import { ensureObjectId, notFoundError } from "@/features/shared/service";
import { educationInputSchema } from "./education.schema";

export interface EducationDTO {
  id: string;
  institution: string | null;
  institutionUrl: string | null;
  degree: string;
  field: string | null;
  location: string | null;
  startDate: string | null;
  endDate: string | null;
  isCurrent: boolean;
  description: string | null;
  highlights: string[];
  order: number;
}

interface EducationLean {
  _id: { toString(): string };
  institution?: string | null;
  institutionUrl?: string | null;
  degree: string;
  field?: string | null;
  location?: string | null;
  startDate?: Date | null;
  endDate?: Date | null;
  isCurrent?: boolean;
  description?: string | null;
  highlights?: string[];
  order?: number;
}

/** Visible education timeline entries in manual order. */
export async function listVisibleEducation(): Promise<EducationDTO[]> {
  await connectDB();

  const docs = (await EducationModel.find({ visible: true })
    .sort({ order: 1, startDate: -1, createdAt: -1 })
    .lean()) as unknown as EducationLean[];

  return docs.map((doc) => ({
    id: doc._id.toString(),
    institution: doc.institution ?? null,
    institutionUrl: doc.institutionUrl ?? null,
    degree: doc.degree,
    field: doc.field ?? null,
    location: doc.location ?? null,
    startDate: toIsoDateOrNull(doc.startDate),
    endDate: toIsoDateOrNull(doc.endDate),
    isCurrent: doc.isCurrent === true,
    description: doc.description ?? null,
    highlights: doc.highlights ?? [],
    order: doc.order ?? 0,
  }));
}

export interface EducationAdminDTO extends EducationDTO {
  visible: boolean;
}

function toEducationAdminDTO(doc: EducationLean & { visible?: boolean }): EducationAdminDTO {
  return {
    id: doc._id.toString(),
    institution: doc.institution ?? null,
    institutionUrl: doc.institutionUrl ?? null,
    degree: doc.degree,
    field: doc.field ?? null,
    location: doc.location ?? null,
    startDate: toIsoDateOrNull(doc.startDate),
    endDate: toIsoDateOrNull(doc.endDate),
    isCurrent: doc.isCurrent === true,
    description: doc.description ?? null,
    highlights: doc.highlights ?? [],
    order: doc.order ?? 0,
    visible: doc.visible !== false,
  };
}

/** Admin list including hidden entries. */
export async function listAdminEducation(): Promise<EducationAdminDTO[]> {
  await connectDB();
  const docs = (await EducationModel.find()
    .sort({ order: 1, startDate: -1, createdAt: -1 })
    .lean()) as unknown as Array<EducationLean & { visible?: boolean }>;
  return docs.map(toEducationAdminDTO);
}

export async function getAdminEducationById(id: string): Promise<EducationAdminDTO | null> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const doc = (await EducationModel.findById(objectId).lean()) as unknown as
    (EducationLean & { visible?: boolean }) | null;
  return doc ? toEducationAdminDTO(doc) : null;
}

export async function createEducation(raw: unknown): Promise<EducationAdminDTO> {
  const input = educationInputSchema.parse(raw);
  await connectDB();
  const created = await EducationModel.create({
    institution: input.institution,
    institutionUrl: input.institutionUrl,
    degree: input.degree,
    field: input.field,
    location: input.location,
    startDate: input.startDate,
    endDate: input.endDate,
    isCurrent: input.isCurrent,
    description: input.description,
    highlights: input.highlights,
    visible: input.visible,
    order: input.order,
  });
  return toEducationAdminDTO(created as unknown as EducationLean & { visible?: boolean });
}

export async function updateEducation(id: string, raw: unknown): Promise<EducationAdminDTO> {
  const objectId = ensureObjectId(id);
  const input = educationInputSchema.parse(raw);
  await connectDB();
  const updated = (await EducationModel.findByIdAndUpdate(
    objectId,
    {
      $set: {
        institution: input.institution,
        institutionUrl: input.institutionUrl,
        degree: input.degree,
        field: input.field,
        location: input.location,
        startDate: input.startDate,
        endDate: input.endDate,
        isCurrent: input.isCurrent,
        description: input.description,
        highlights: input.highlights,
        visible: input.visible,
        order: input.order,
      },
    },
    { returnDocument: "after", runValidators: true },
  ).lean()) as unknown as (EducationLean & { visible?: boolean }) | null;
  if (!updated) throw notFoundError("Education entry");
  return toEducationAdminDTO(updated);
}

export async function deleteEducation(id: string): Promise<{ id: string }> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const deleted = await EducationModel.findByIdAndDelete(objectId).lean();
  if (!deleted) throw notFoundError("Education entry");
  return { id };
}
