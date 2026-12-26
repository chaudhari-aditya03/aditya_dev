import { connection } from "next/server";
import Link from "next/link";
import { REQUEST_STATUSES } from "@/config/content";
import { listCollaborationRequests } from "@/features/collaboration/collaboration.service";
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
  title: "Collaboration requests — Admin",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminRequestsPage({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const raw = await searchParams;
  const statusParam = Array.isArray(raw.status) ? raw.status[0] : raw.status;
  const filter =
    statusParam && (REQUEST_STATUSES as readonly string[]).includes(statusParam)
      ? statusParam
      : "all";

  const all = await listCollaborationRequests();
  const rows = filter === "all" ? all : all.filter((request) => request.status === filter);

  return (
    <div>
      <AdminPageHeader
        title="Collaboration requests"
        description="Every public collaboration submission, newest first. Open one to triage status and notes."
      />

      <div
        role="group"
        aria-label="Filter requests by status"
        className="mb-5 flex flex-wrap gap-2"
      >
        {["all", ...REQUEST_STATUSES].map((status) => (
          <Link
            key={status}
            href={status === "all" ? "/admin/requests" : `/admin/requests?status=${status}`}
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
          title="No requests here"
          description={
            filter === "all"
              ? "Collaboration requests from the public form will appear here."
              : `No requests with status “${filter}” right now.`
          }
        />
      ) : (
        <AdminTableShell label="Collaboration requests">
          <thead>
            <tr>
              <AdminTh>Request</AdminTh>
              <AdminTh>Sender</AdminTh>
              <AdminTh>Type</AdminTh>
              <AdminTh>Status</AdminTh>
              <AdminTh>Received</AdminTh>
            </tr>
          </thead>
          <tbody>
            {rows.map((request) => (
              <tr key={request.id}>
                <AdminTd className="text-text">
                  <Link
                    href={`/admin/requests/${request.id}`}
                    className="font-medium underline decoration-transparent underline-offset-4 transition-colors hover:decoration-accent-line"
                  >
                    {request.reference}
                  </Link>
                </AdminTd>
                <AdminTd>
                  {request.name}
                  <span className="block text-xs text-text-muted">{request.email}</span>
                </AdminTd>
                <AdminTd>{request.collaborationType}</AdminTd>
                <AdminTd>
                  <StatusBadge status={request.status} />
                </AdminTd>
                <AdminTd>{formatLongDate(request.createdAt) ?? "—"}</AdminTd>
              </tr>
            ))}
          </tbody>
        </AdminTableShell>
      )}
    </div>
  );
}
