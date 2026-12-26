import "server-only";
import { getServerEnv } from "@/lib/env.server";

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const EMAIL_TIMEOUT_MS = 5_000;
const DEFAULT_FROM = "ADITYA.DEV <onboarding@resend.dev>";

export interface SubmissionNotificationInput {
  kind: "message" | "request";
  reference: string;
  name: string;
  email: string;
  subject?: string | null;
  collaborationType?: string | null;
  role?: string | null;
  message: string;
}

export interface NotificationEmail {
  subject: string;
  text: string;
}

/** Build the owner notification subject/body for a public submission. */
export function buildSubmissionNotification(input: SubmissionNotificationInput): NotificationEmail {
  if (input.kind === "message") {
    return {
      subject: input.subject
        ? `[${input.reference}] ${input.subject}`
        : `[${input.reference}] New contact message`,
      text: [
        `New contact message (${input.reference})`,
        "",
        `From: ${input.name} <${input.email}>`,
        "",
        input.message,
      ].join("\n"),
    };
  }
  return {
    subject: `[${input.reference}] New collaboration request${input.collaborationType ? ` — ${input.collaborationType}` : ""}`,
    text: [
      `New collaboration request (${input.reference})`,
      "",
      `From: ${input.name}${input.role ? ` (${input.role})` : ""} <${input.email}>`,
      input.collaborationType ? `Type: ${input.collaborationType}` : "",
      "",
      input.message,
    ]
      .filter(Boolean)
      .join("\n"),
  };
}

export interface SendNotificationResult {
  sent: boolean;
  /** True when email env is not configured (submission still succeeds). */
  skipped: boolean;
}

/**
 * Send the owner notification via the Resend REST API. Disabled (skipped)
 * unless both `RESEND_API_KEY` and `ADMIN_NOTIFICATION_EMAIL` are configured.
 * Never throws — notification failure must not fail a stored submission.
 */
export async function sendSubmissionNotification(
  input: SubmissionNotificationInput,
): Promise<SendNotificationResult> {
  const env = getServerEnv();
  const apiKey = env.RESEND_API_KEY;
  const to = env.ADMIN_NOTIFICATION_EMAIL;
  if (!apiKey || !to) return { sent: false, skipped: true };

  const { subject, text } = buildSubmissionNotification(input);

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.NOTIFY_FROM_EMAIL ?? DEFAULT_FROM,
        to: [to],
        reply_to: input.email,
        subject,
        text,
      }),
      signal: AbortSignal.timeout(EMAIL_TIMEOUT_MS),
    });
    return { sent: response.ok, skipped: false };
  } catch {
    return { sent: false, skipped: false };
  }
}
