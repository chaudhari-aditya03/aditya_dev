import "server-only";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/db/mongodb";
import { toIsoDate } from "@/lib/serialization";
import { ContactMessageModel } from "@/models/contact-message";
import { ensureObjectId, notFoundError } from "@/features/shared/service";
import { withUniqueReference } from "@/features/shared/submissions";
import { contactMessageInputSchema, contactMessageUpdateSchema } from "./contact.schema";
import type {
  ContactMessageAdminDTO,
  ContactStatus,
  CreatedContactMessageDTO,
} from "./contact.types";

export interface ContactSubmissionMeta {
  ipHash: string | null;
  userAgent: string | null;
}

/**
 * Public contact submission. Reference is derived from a fresh ObjectId with
 * uniqueness retry; records always start in status `new` with no sample flag.
 */
export async function createContactMessage(
  raw: unknown,
  meta: ContactSubmissionMeta,
): Promise<CreatedContactMessageDTO> {
  const input = contactMessageInputSchema.parse(raw);
  await connectDB();

  const created = await withUniqueReference("MSG", async ({ id, reference }) => {
    const doc = await ContactMessageModel.create({
      _id: id,
      reference,
      name: input.name,
      email: input.email,
      subject: input.subject,
      message: input.message,
      status: "new",
      adminNotes: null,
      ipHash: meta.ipHash,
      userAgent: meta.userAgent,
      notificationSentAt: null,
    });
    return doc;
  });

  return {
    id: created._id.toString(),
    reference: created.reference,
    createdAt: toIsoDate(created.createdAt),
  };
}

interface ContactLean {
  _id: Types.ObjectId;
  reference: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: ContactStatus;
  adminNotes?: string | null;
  notificationSentAt?: Date | null;
  createdAt: Date;
}

function toAdminDTO(doc: ContactLean): ContactMessageAdminDTO {
  return {
    id: doc._id.toString(),
    reference: doc.reference,
    name: doc.name,
    email: doc.email,
    subject: doc.subject,
    message: doc.message,
    status: doc.status,
    adminNotes: doc.adminNotes ?? null,
    notificationSentAt: doc.notificationSentAt ? toIsoDate(doc.notificationSentAt) : null,
    createdAt: toIsoDate(doc.createdAt),
  };
}

/** Admin inbox list (newest first). Includes admin-only notes. */
export async function listContactMessages(): Promise<ContactMessageAdminDTO[]> {
  await connectDB();
  const docs = (await ContactMessageModel.find()
    .select("+adminNotes")
    .sort({ createdAt: -1 })
    .lean()) as unknown as ContactLean[];
  return docs.map(toAdminDTO);
}

export async function getContactMessageById(id: string): Promise<ContactMessageAdminDTO | null> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const doc = (await ContactMessageModel.findById(objectId)
    .select("+adminNotes")
    .lean()) as unknown as ContactLean | null;
  return doc ? toAdminDTO(doc) : null;
}

export async function updateContactMessage(
  id: string,
  raw: unknown,
): Promise<ContactMessageAdminDTO> {
  const objectId = ensureObjectId(id);
  const input = contactMessageUpdateSchema.parse(raw);
  await connectDB();

  const set: Record<string, unknown> = { status: input.status };
  if (input.adminNotes !== undefined) set.adminNotes = input.adminNotes;

  const updated = (await ContactMessageModel.findByIdAndUpdate(
    objectId,
    { $set: set },
    { returnDocument: "after", runValidators: true },
  )
    .select("+adminNotes")
    .lean()) as unknown as ContactLean | null;
  if (!updated) throw notFoundError("Contact message");
  return toAdminDTO(updated);
}

export async function deleteContactMessage(id: string): Promise<{ id: string }> {
  const objectId = ensureObjectId(id);
  await connectDB();
  const deleted = await ContactMessageModel.findByIdAndDelete(objectId).lean();
  if (!deleted) throw notFoundError("Contact message");
  return { id: objectId.toString() };
}

/** Stamp `notificationSentAt` after a successful owner email notification. */
export async function recordContactNotificationSent(id: string): Promise<void> {
  const objectId = ensureObjectId(id);
  await connectDB();
  await ContactMessageModel.findByIdAndUpdate(objectId, {
    $set: { notificationSentAt: new Date() },
  });
}
