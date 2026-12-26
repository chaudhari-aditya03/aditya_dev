import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Mail } from "lucide-react";
import { REQUEST_STATUSES } from "@/config/content";
import { getCollaborationRequestById } from "@/features/collaboration/collaboration.service";
import { formatLongDate } from "@/lib/format";
import { externalLinkAttributes, isSafePublicUrl } from "@/lib/url";
import { StatusActions } from "@/components/admin/admin-form";
import { SubmissionStatusForm } from "@/components/admin/submission-actions";
import { AdminPageHeader, StatusBadge } from "@/components/admin/admin-ui";
import { deleteRequestAction } from "@/features/admin/site-actions";
import { buttonStyles } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";

export const instant = false;
export const metadata = {
  title: "Request detail — Admin",
  robots: { index: false, follow: false },
};

export default async function AdminRequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const request = await getCollaborationRequestById(id);
  if (!request) notFound();

  const mailto = `mailto:${request.email}?subject=${encodeURIComponent(`Re: ${request.reference} — collaboration`)}\n&body=${encodeURIComponent("")}`;

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href="/admin/requests"
        className="inline-flex items-center gap-1.5 font-mono text-[0.6875rem] font-medium tracking-[0.08em] text-text-muted uppercase transition-colors hover:text-text"
      >
        <ArrowLeft aria-hidden="true" className="size-3.5" />
        All requests
      </Link>

      <AdminPageHeader
        title={`Request ${request.reference}`}
        description={`${request.name} · ${request.role} · ${request.collaborationType}`}
        action={
          <>
            <StatusBadge status={request.status} />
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
            Project description
          </h2>
          <p className="mt-4 text-sm leading-relaxed whitespace-pre-wrap text-text-secondary">
            {request.projectDescription}
          </p>
          {request.links.length > 0 ? (
            <div className="mt-5 border-t border-border pt-4">
              <h3 className="font-mono text-[0.625rem] leading-none tracking-[0.1em] text-text-muted uppercase">
                Links from the sender
              </h3>
              <ul className="mt-3 space-y-2">
                {request.links.map((url) => (
                  <li key={url}>
                    {isSafePublicUrl(url) && /^https?:\/\//i.test(url.trim()) ? (
                      <a
                        href={url.trim()}
                        {...externalLinkAttributes(url.trim())}
                        className="inline-flex max-w-full items-center gap-1.5 text-sm text-accent-text underline decoration-accent-line underline-offset-4 hover:decoration-accent"
                      >
                        <span className="truncate">{url}</span>
                        <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />
                      </a>
                    ) : (
                      <span className="font-mono text-xs text-text-muted">
                        {url} (not a safe link)
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <p className="mt-5 border-t border-border pt-4 font-mono text-[0.625rem] leading-relaxed tracking-[0.06em] text-text-muted uppercase">
            Received {formatLongDate(request.createdAt) ?? "—"}
            {request.notificationSentAt
              ? ` · owner notified ${formatLongDate(request.notificationSentAt)}`
              : " · owner notification not sent"}
          </p>
        </Panel>

        <SubmissionStatusForm
          kind="request"
          id={request.id}
          status={request.status}
          adminNotes={request.adminNotes}
          statusOptions={REQUEST_STATUSES.map((status) => ({ value: status, label: status }))}
          successPath={`/admin/requests/${request.id}`}
        />

        <div className="flex justify-end">
          <StatusActions
            id={request.id}
            status={request.status}
            itemLabel={`request ${request.reference}`}
            onDelete={deleteRequestAction}
          />
        </div>
      </div>
    </div>
  );
}
