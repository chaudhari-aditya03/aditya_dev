import { connection } from "next/server";
import Link from "next/link";
import { CONTACT_STATUSES } from "@/config/content";
import { listContactMessages } from "@/features/contact/contact.service";
import { formatLongDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  AdminEmptyState,
  AdminPageHeader,
  AdminTableShell,
  AdminTd,
  AdminTh,
  StatusBadge,
} from "@/components/admin/admin-ui";

export const instant = false;
export const metadata = {
  title: "Contact messages — Admin",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminMessagesPage({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const raw = await searchParams;
  const statusParam = Array.isArray(raw.status) ? raw.status[0] : raw.status;
  const filter =
    statusParam && (CONTACT_STATUSES as readonly string[]).includes(statusParam)
      ? statusParam
      : "all";

  const all = await listContactMessages();
  const rows = filter === "all" ? all : all.filter((message) => message.status === filter);

  return (
    <div>
      <AdminPageHeader
        title="Contact messages"
        description="Every public contact-form submission, newest first."
      />

      <div
        role="group"
        aria-label="Filter messages by status"
        className="mb-5 flex flex-wrap gap-2"
      >
        {["all", ...CONTACT_STATUSES].map((status) => (
          <Link
            key={status}
            href={status === "all" ? "/admin/messages" : `/admin/messages?status=${status}`}
            aria-current={filter === status ? "true" : undefined}
            className={cn(
              "inline-flex min-h-10 items-center rounded-pill border px-4 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.08em] uppercase transition-colors",
              filter === status
                ? "border-accent-line bg-accent-soft text-accent-text"
                : "border-border bg-surface-1 text-text-secondary hover:border-border-strong hover:text-text",
            )}
          >
            {status}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <AdminEmptyState
          title="No messages here"
          description={
            filter === "all"
              ? "Contact messages from the public form will appear here."
              : `No messages with status “${filter}” right now.`
          }
        />
      ) : (
        <AdminTableShell label="Contact messages">
          <thead>
            <tr>
              <AdminTh>Message</AdminTh>
              <AdminTh>Sender</AdminTh>
              <AdminTh>Subject</AdminTh>
              <AdminTh>Status</AdminTh>
              <AdminTh>Received</AdminTh>
            </tr>
          </thead>
          <tbody>
            {rows.map((message) => (
              <tr key={message.id}>
                <AdminTd className="text-text">
                  <Link
                    href={`/admin/messages/${message.id}`}
                    className="font-medium underline decoration-transparent underline-offset-4 transition-colors hover:decoration-accent-line"
                  >
                    {message.reference}
                  </Link>
                </AdminTd>
                <AdminTd>
                  {message.name}
                  <span className="block text-xs text-text-muted">{message.email}</span>
                </AdminTd>
                <AdminTd className="max-w-56">
                  <span className="block truncate">{message.subject}</span>
                </AdminTd>
                <AdminTd>
                  <StatusBadge status={message.status} />
                </AdminTd>
                <AdminTd>{formatLongDate(message.createdAt) ?? "—"}</AdminTd>
              </tr>
            ))}
          </tbody>
        </AdminTableShell>
      )}
    </div>
  );
}
