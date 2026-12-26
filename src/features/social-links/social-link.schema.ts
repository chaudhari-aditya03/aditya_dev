import { z } from "zod";
import { SOCIAL_PLATFORMS } from "@/config/content";
import { iconKeySchema, orderSchema } from "@/lib/validation/common";
import { isHttpsUrl } from "@/lib/validation/rules";

export const socialPlatformSchema = z.enum(SOCIAL_PLATFORMS);

export const socialLinkInputSchema = z
  .object({
    platform: socialPlatformSchema,
    label: z.string().trim().min(2).max(50),
    url: z.string().trim().refine(isHttpsUrl, "Social URL must be an https:// URL").nullable(),
    iconKey: iconKeySchema.nullable().optional(),
    visible: z.boolean().default(false),
    order: orderSchema.default(0),
  })
  .strict()
  .refine((value) => !(value.visible && value.url === null), {
    message: "A social link must have a URL before it can be visible",
    path: ["visible"],
  });

export type SocialLinkInput = z.infer<typeof socialLinkInputSchema>;
