import "server-only";
import mongoose, { type Types } from "mongoose";
import { connectDB } from "@/lib/db/mongodb";
import { SocialLinkModel, type SocialPlatform } from "@/models/social-link";
import { ensureObjectId, notFoundError } from "@/features/shared/service";
import { socialLinkInputSchema } from "./social-link.schema";

export interface PublicSocialLinkDTO {
  id: string;
  platform: SocialPlatform;
  label: string;
  url: string;
  iconKey: string | null;
}

interface SocialLinkLean {
  _id: Types.ObjectId;
  platform: SocialPlatform;
  label: string;
  url?: string | null;
  iconKey?: string | null;
  visible?: boolean;
  order?: number;
}

/** Visible social links with a configured URL, ordered for public display. */
export async function listVisibleSocialLinks(): Promise<PublicSocialLinkDTO[]> {
  await connectDB();

  const docs = (await SocialLinkModel.find({
    visible: true,
    url: mongoose.trusted({ $nin: [null, ""] }),
  })
    .sort({ order: 1, label: 1 })
    .lean()) as unknown as SocialLinkLean[];

  return docs
    .filter(
      (doc): doc is SocialLinkLean & { url: string } =>
        typeof doc.url === "string" && doc.url.length > 0,
    )
    .map((doc) => ({
      id: doc._id.toString(),
      platform: doc.platform,
      label: doc.label,
      url: doc.url,
      iconKey: doc.iconKey ?? null,
    }));
}

export interface SocialLinkAdminDTO {
  id: string;
  platform: SocialPlatform;
  label: string;
  url: string | null;
  iconKey: string | null;
  visible: boolean;
  order: number;
}

function toSocialLinkAdminDTO(doc: SocialLinkLean): SocialLinkAdminDTO {
  return {
    id: doc._id.toString(),
    platform: doc.platform,
    label: doc.label,
    url: doc.url ?? null,
    iconKey: doc.iconKey ?? null,
    visible: doc.visible === true,
    order: doc.order ?? 0,
  };
}

/** Admin list including hidden/unconfigured links. */
export async function listAdminSocialLinks(): Promise<SocialLinkAdminDTO[]> {
  await connectDB();
  const docs = (await SocialLinkModel.find()
    .sort({ order: 1, label: 1 })
    .lean()) as unknown as SocialLinkLean[];
  return docs.map(toSocialLinkAdminDTO);
}

export async function getAdminSocialLinkById(id: string): Promise<SocialLinkAdminDTO | null> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const doc = (await SocialLinkModel.findById(objectId).lean()) as unknown as SocialLinkLean | null;
  return doc ? toSocialLinkAdminDTO(doc) : null;
}

export async function createSocialLink(raw: unknown): Promise<SocialLinkAdminDTO> {
  const input = socialLinkInputSchema.parse(raw);
  await connectDB();
  const created = await SocialLinkModel.create({
    platform: input.platform,
    label: input.label,
    url: input.url,
    iconKey: input.iconKey ?? null,
    visible: input.visible,
    order: input.order,
  });
  return toSocialLinkAdminDTO(created as unknown as SocialLinkLean);
}

export async function updateSocialLink(id: string, raw: unknown): Promise<SocialLinkAdminDTO> {
  const objectId = ensureObjectId(id);
  const input = socialLinkInputSchema.parse(raw);
  await connectDB();
  const updated = (await SocialLinkModel.findByIdAndUpdate(
    objectId,
    {
      $set: {
        platform: input.platform,
        label: input.label,
        url: input.url,
        iconKey: input.iconKey ?? null,
        visible: input.visible,
        order: input.order,
      },
    },
    { returnDocument: "after", runValidators: true },
  ).lean()) as unknown as SocialLinkLean | null;
  if (!updated) throw notFoundError("Social link");
  return toSocialLinkAdminDTO(updated);
}

export async function deleteSocialLink(id: string): Promise<{ id: string }> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const deleted = await SocialLinkModel.findByIdAndDelete(objectId).lean();
  if (!deleted) throw notFoundError("Social link");
  return { id };
}
