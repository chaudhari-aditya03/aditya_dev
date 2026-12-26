import {
  createCollaborationRequest,
  recordCollaborationNotificationSent,
} from "@/features/collaboration/collaboration.service";
import { collaborationRequestInputSchema } from "@/features/collaboration/collaboration.schema";
import { handlePublicSubmission, type CreatedSubmission } from "@/features/shared/submission-route";
import { sendSubmissionNotification } from "@/lib/notifications/email";

/** Public collaboration request endpoint. See `handlePublicSubmission`. */
export async function POST(request: Request) {
  return handlePublicSubmission(request, {
    ipScope: "collaborationIp",
    emailScope: "collaborationEmail",
    ipKeyPrefix: "collaboration",
    emailKeyPrefix: "collaboration",
    parse: (body) =>
      collaborationRequestInputSchema.parse({
        name: body.name,
        email: body.email,
        role: body.role,
        collaborationType: body.collaborationType,
        projectDescription: body.projectDescription,
        links: body.links ?? [],
      }),
    emailOf: (input) => input.email,
    textOf: (body) =>
      [body.projectDescription, body.role]
        .filter((value): value is string => typeof value === "string")
        .join("\n"),
    create: (input, meta) => createCollaborationRequest(input, meta),
    notify: async (created: CreatedSubmission, input) => {
      const result = await sendSubmissionNotification({
        kind: "request",
        reference: created.reference,
        name: input.name,
        email: input.email,
        role: input.role,
        collaborationType: input.collaborationType,
        message: input.projectDescription,
      });
      if (result.sent) await recordCollaborationNotificationSent(created.id);
    },
  });
}
