import { z } from "zod";
import { CONTACT_STATUSES } from "@/config/content";
import { emailSchema } from "@/lib/validation/common";

/** Strict public submission schema for contact messages (no status/reference accepted). */
export const contactMessageInputSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    email: emailSchema,
    subject: z.string().trim().min(3).max(120),
    message: z.string().trim().min(20).max(4_000),
  })
  .strict();

export type ContactMessageInput = z.infer<typeof contactMessageInputSchema>;

export const contactMessageUpdateSchema = z
  .object({
    status: z.enum(CONTACT_STATUSES),
    adminNotes: z.string().trim().max(4_000).nullable().optional(),
  })
  .strict();

export type ContactMessageUpdate = z.infer<typeof contactMessageUpdateSchema>;
