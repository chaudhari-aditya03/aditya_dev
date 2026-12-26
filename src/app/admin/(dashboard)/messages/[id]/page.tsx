import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail } from "lucide-react";
import { CONTACT_STATUSES } from "@/config/content";
import { getContactMessageById } from "@/features/contact/contact.service";
import { formatLongDate } from "@/lib/format";
import { StatusActions } from "@/components/admin/admin-form";
import { SubmissionStatusForm } from "@/components/admin/submission-actions";
import { AdminPageHeader, StatusBadge } from "@/components/admin/admin-ui";
import { deleteMessageAction } from "@/features/admin/site-actions";
import { buttonStyles } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";

export const instant = false;
export const metadata = {
  title: "Message detail — Admin",
  robots: { index: false, follow: false },
};

export default async function AdminMessageDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const message = await getContactMessageById(id);
  if (!message) notFound();

  const mailto = `mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject} (${message.reference})`)}`;

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href="/admin/messages"
        className="inline-flex items-center gap-1.5 font-mono text-[0.6875rem] font-medium tracking-[0.08em] text-text-muted uppercase transition-colors hover:text-text"
      >
        <ArrowLeft aria-hidden="true" className="size-3.5" />
        All messages
      </Link>

      <AdminPageHeader
        title={`Message ${message.reference}`}
        description={`${message.name} · ${message.subject}`}
        action={
          <>
            <StatusBadge status={message.status} />
            <a href={mailto} className={buttonStyles({ variant: "secondary", size: "md" })}>
              <Mail aria-hidden="true" className="size-4" />
              Reply by email
            </a>
          </>
        }
      />

      <div className="flex flex-col gap-6">
        <Panel padding="md">
          <h2 className="font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-text-muted uppercase">
            Message
          </h2>
          <p className="mt-4 text-sm leading-relaxed whitespace-pre-wrap text-text-secondary">
            {message.message}
          </p>
          <p className="mt-5 border-t border-border pt-4 font-mono text-[0.625rem] leading-relaxed tracking-[0.06em] text-text-muted uppercase">
            Received {formatLongDate(message.createdAt) ?? "—"}
            {message.notificationSentAt
              ? ` · owner notified ${formatLongDate(message.notificationSentAt)}`
              : " · owner notification not sent"}
          </p>
        </Panel>

        <SubmissionStatusForm
          kind="message"
          id={message.id}
          status={message.status}
          adminNotes={message.adminNotes}
          statusOptions={CONTACT_STATUSES.map((status) => ({ value: status, label: status }))}
          successPath={`/admin/messages/${message.id}`}
        />

        <div className="flex justify-end">
          <StatusActions
            id={message.id}
            status={message.status}
            itemLabel={`message ${message.reference}`}
            onDelete={deleteMessageAction}
          />
        </div>
      </div>
    </div>
  );
}
