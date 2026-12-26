import { connection } from "next/server";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  CircleAlert,
  FolderGit2,
  Info,
  Layers,
  Mail,
  MessagesSquare,
  Newspaper,
} from "lucide-react";
import { getAdminOverview, type ContentCounts } from "@/features/admin/overview.service";
import { formatLongDate } from "@/lib/format";
import { AdminPageHeader, StatusBadge } from "@/components/admin/admin-ui";
import { buttonStyles } from "@/components/ui/button";
import { EditorialPanel, Panel } from "@/components/ui/panel";

export const instant = false;

export const metadata = { title: "Overview — Admin", robots: { index: false, follow: false } };

function CountCard({
  href,
  label,
  counts,
  icon: Icon,
}: {
  href: string;
  label: string;
  counts: ContentCounts;
  icon: typeof FolderGit2;
}) {
  return (
    <Link
      href={href}
      className="group rounded-md border border-border bg-surface-1 p-4 transition-colors hover:border-border-strong"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="inline-flex items-center gap-2 font-mono text-[0.625rem] leading-none font-medium tracking-[0.1em] text-text-muted uppercase">
          <Icon aria-hidden="true" className="size-3.5 text-accent-text" />
          {label}
        </p>
        <ArrowUpRight
          aria-hidden="true"
          className="size-3.5 text-text-faint transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none"
        />
      </div>
      <p className="mt-3 font-sans text-3xl leading-none font-bold tracking-[-0.02em] text-text">
        {counts.total}
      </p>
      <p className="mt-2 font-mono text-[0.625rem] leading-relaxed tracking-[0.06em] text-text-muted uppercase">
        {counts.published} published · {counts.draft} draft
        {counts.needsReview > 0 ? ` · ${counts.needsReview} to review` : ""}
      </p>
    </Link>
  );
}

export default async function AdminOverviewPage() {
  await connection();
  const overview = await getAdminOverview();

  const cards = [
    { href: "/admin/projects", label: "Projects", counts: overview.projects, icon: FolderGit2 },
    { href: "/admin/articles", label: "Articles", counts: overview.articles, icon: Newspaper },
    { href: "/admin/learning", label: "Learning", counts: overview.learning, icon: BookOpen },
    {
      href: "/admin/experiments",
      label: "Experiments",
      counts: overview.experiments,
      icon: Layers,
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title="Overview"
        description="Everything on the desk at a glance. Sample and draft states are explicit — nothing here publishes itself."
        action={
          <>
            <Link href="/admin/projects/new" className={buttonStyles({ size: "md" })}>
              New project
            </Link>
            <Link href="/" className={buttonStyles({ variant: "secondary", size: "md" })}>
              View site
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <CountCard key={card.label} {...card} />
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <section aria-labelledby="checklist-title" className="min-w-0 lg:col-span-5">
          <h2
            id="checklist-title"
            className="font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-text-muted uppercase"
          >
            Content health
          </h2>
          <Panel padding="md" className="mt-3 min-w-0">
            <ul className="divide-y divide-border">
              {overview.checklist.map((item) => (
                <li key={item.label} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                  {item.state === "ok" ? (
                    <CheckCircle2
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-success"
                    />
                  ) : item.state === "attention" ? (
                    <CircleAlert
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-warning"
                    />
                  ) : (
                    <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent-cyan" />
                  )}
                  <div className="min-w-0">
                    <Link
                      href={item.href}
                      className="text-sm font-medium text-text underline decoration-transparent underline-offset-4 transition-colors hover:decoration-accent-line"
                    >
                      {item.label}
                    </Link>
                    <p className="mt-0.5 text-xs leading-relaxed text-text-muted">{item.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>

          <EditorialPanel signal padding="md" className="mt-5 min-w-0">
            <h2 className="font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-text-muted uppercase">
              Quick actions
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="/admin/articles/new"
                className={buttonStyles({ variant: "secondary", size: "sm" })}
              >
                New article
              </Link>
              <Link
                href="/admin/learning/new"
                className={buttonStyles({ variant: "secondary", size: "sm" })}
              >
                New resource
              </Link>
              <Link
                href="/admin/experiments/new"
                className={buttonStyles({ variant: "secondary", size: "sm" })}
              >
                New experiment
              </Link>
              <Link href="/admin/media" className={buttonStyles({ variant: "signal", size: "sm" })}>
                Media library
              </Link>
            </div>
          </EditorialPanel>
        </section>

        <section aria-labelledby="inbox-title" className="min-w-0 lg:col-span-7">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2
              id="inbox-title"
              className="font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-text-muted uppercase"
            >
              Recent submissions
            </h2>
            <p className="font-mono text-[0.625rem] tracking-[0.08em] text-text-muted uppercase">
              {overview.newRequests} new requests · {overview.newMessages} new messages
            </p>
          </div>
          <Panel padding="md" className="mt-3 min-w-0">
            {overview.recentSubmissions.length > 0 ? (
              <ul className="divide-y divide-border">
                {overview.recentSubmissions.map((submission) => (
                  <li
                    key={`${submission.kind}-${submission.id}`}
                    className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    {submission.kind === "request" ? (
                      <MessagesSquare
                        aria-hidden="true"
                        className="size-4 shrink-0 text-accent-text"
                      />
                    ) : (
                      <Mail aria-hidden="true" className="size-4 shrink-0 text-accent-cyan" />
                    )}
                    <div className="min-w-0 flex-1">
                      <Link
                        href={
                          submission.kind === "request"
                            ? `/admin/requests/${submission.id}`
                            : `/admin/messages/${submission.id}`
                        }
                        className="block truncate text-sm font-medium text-text underline decoration-transparent underline-offset-4 transition-colors hover:decoration-accent-line"
                      >
                        {submission.name} — {submission.summary}
                      </Link>
                      <p className="font-mono text-[0.625rem] tracking-[0.06em] text-text-muted uppercase">
                        {submission.reference} · {formatLongDate(submission.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={submission.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-text-secondary">
                No submissions yet. Collaboration requests and contact messages will land here.
              </p>
            )}
            <Link
              href="/admin/requests"
              className="mt-4 inline-flex items-center gap-1.5 font-mono text-[0.6875rem] font-medium tracking-[0.08em] text-accent-text uppercase"
            >
              Open inbox
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </Panel>

          <h2 className="mt-6 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-text-muted uppercase">
            Recent audit activity
          </h2>
          <Panel padding="md" className="mt-3 min-w-0">
            {overview.recentAudit.length > 0 ? (
              <ul className="divide-y divide-border">
                {overview.recentAudit.map((entry) => (
                  <li key={entry.id} className="py-2.5 first:pt-0 last:pb-0">
                    <p className="text-sm text-text-secondary">{entry.summary}</p>
                    <p className="mt-0.5 font-mono text-[0.625rem] tracking-[0.06em] text-text-muted uppercase">
                      {entry.action} · {entry.resource} · {entry.actorEmail} ·{" "}
                      {formatLongDate(entry.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-text-secondary">
                No audit entries yet. Sign-ins and edits will appear here.
              </p>
            )}
          </Panel>
        </section>
      </div>
    </div>
  );
}
