import "server-only";
import { connectDB } from "@/lib/db/mongodb";
import { SkillModel } from "@/models/skill";
import { ensureObjectId, notFoundError } from "@/features/shared/service";
import { skillInputSchema } from "./skill.schema";

export interface SkillDTO {
  id: string;
  name: string;
  slug: string;
  categorySlug: string;
  description: string;
  usageNote: string | null;
  iconKey: string | null;
  isCore: boolean;
  order: number;
}

interface SkillLean {
  _id: { toString(): string };
  name: string;
  slug: string;
  categorySlug: string;
  description: string;
  usageNote?: string | null;
  iconKey?: string | null;
  isCore?: boolean;
  visible?: boolean;
  order?: number;
}

/** Visible skills grouped in display order for the Stack Explorer. */
export async function listVisibleSkills(): Promise<SkillDTO[]> {
  await connectDB();

  const docs = (await SkillModel.find({ visible: true })
    .sort({ categorySlug: 1, order: 1, name: 1 })
    .lean()) as unknown as SkillLean[];

  return docs.map((doc) => ({
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    categorySlug: doc.categorySlug,
    description: doc.description,
    usageNote: doc.usageNote ?? null,
    iconKey: doc.iconKey ?? null,
    isCore: doc.isCore === true,
    order: doc.order ?? 0,
  }));
}

export interface SkillAdminDTO extends SkillDTO {
  visible: boolean;
}

function toSkillAdminDTO(doc: SkillLean): SkillAdminDTO {
  return {
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    categorySlug: doc.categorySlug,
    description: doc.description,
    usageNote: doc.usageNote ?? null,
    iconKey: doc.iconKey ?? null,
    isCore: doc.isCore === true,
    order: doc.order ?? 0,
    visible: doc.visible !== false,
  };
}

/** Admin list including hidden skills. */
export async function listAdminSkills(): Promise<SkillAdminDTO[]> {
  await connectDB();
  const docs = (await SkillModel.find()
    .sort({ categorySlug: 1, order: 1, name: 1 })
    .lean()) as unknown as SkillLean[];
  return docs.map(toSkillAdminDTO);
}

export async function getAdminSkillById(id: string): Promise<SkillAdminDTO | null> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const doc = (await SkillModel.findById(objectId).lean()) as unknown as SkillLean | null;
  return doc ? toSkillAdminDTO(doc) : null;
}

export async function createSkill(raw: unknown): Promise<SkillAdminDTO> {
  const input = skillInputSchema.parse(raw);
  await connectDB();
  const created = await SkillModel.create({
    name: input.name,
    slug: input.slug,
    categorySlug: input.categorySlug,
    description: input.description,
    usageNote: input.usageNote ?? null,
    iconKey: input.iconKey ?? null,
    isCore: input.isCore,
    visible: input.visible,
    order: input.order,
  });
  return toSkillAdminDTO(created as unknown as SkillLean);
}

export async function updateSkill(id: string, raw: unknown): Promise<SkillAdminDTO> {
  const objectId = ensureObjectId(id);
  const input = skillInputSchema.parse(raw);
  await connectDB();
  const updated = (await SkillModel.findByIdAndUpdate(
    objectId,
    {
      $set: {
        name: input.name,
        slug: input.slug,
        categorySlug: input.categorySlug,
        description: input.description,
        usageNote: input.usageNote ?? null,
        iconKey: input.iconKey ?? null,
        isCore: input.isCore,
        visible: input.visible,
        order: input.order,
      },
    },
    { returnDocument: "after", runValidators: true },
  ).lean()) as unknown as SkillLean | null;
  if (!updated) throw notFoundError("Skill");
  return toSkillAdminDTO(updated);
}

export async function deleteSkill(id: string): Promise<{ id: string }> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const deleted = await SkillModel.findByIdAndDelete(objectId).lean();
  if (!deleted) throw notFoundError("Skill");
  return { id };
}
