import {
  createContactMessage,
  recordContactNotificationSent,
} from "@/features/contact/contact.service";
import { contactMessageInputSchema } from "@/features/contact/contact.schema";
import { handlePublicSubmission, type CreatedSubmission } from "@/features/shared/submission-route";
import { sendSubmissionNotification } from "@/lib/notifications/email";

/** Public contact form endpoint. See `handlePublicSubmission` for the pipeline. */
export async function POST(request: Request) {
  return handlePublicSubmission(request, {
    ipScope: "contactIp",
    emailScope: "contactEmail",
    ipKeyPrefix: "contact",
    emailKeyPrefix: "contact",
    parse: (body) =>
      contactMessageInputSchema.parse({
        name: body.name,
        email: body.email,
        subject: body.subject,
        message: body.message,
      }),
    emailOf: (input) => input.email,
    textOf: (body) =>
      [body.subject, body.message]
        .filter((value): value is string => typeof value === "string")
        .join("\n"),
    create: (input, meta) => createContactMessage(input, meta),
    notify: async (created: CreatedSubmission, input) => {
      const result = await sendSubmissionNotification({
        kind: "message",
        reference: created.reference,
        name: input.name,
        email: input.email,
        subject: input.subject,
        message: input.message,
      });
      if (result.sent) await recordContactNotificationSent(created.id);
    },
  });
}
