import Link from "next/link";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  FileText,
  FlaskConical,
  FolderGit2,
  GitBranch,
  History,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatLogDay } from "@/lib/format";
import { externalLinkAttributes, isInternalPath, isSafePublicUrl } from "@/lib/url";
import { categoryLabel } from "@/config/labels";
import type { ActivityDTO } from "@/features/activities/activity.types";
import type { CategoryDTO } from "@/features/taxonomy/taxonomy.service";
import { AccentText } from "@/components/shared/accent-text";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";

export interface ActivityLogProps {
  activities: ActivityDTO[];
  categories?: CategoryDTO[];
}

const ACTIVITY_ICONS: Record<string, LucideIcon> = {
  project: FolderGit2,
  experiment: FlaskConical,
  article: FileText,
  learning: BookOpen,
  "open-source": GitBranch,
  milestone: Award,
};

function ActivityRow({ activity, categoryName }: { activity: ActivityDTO; categoryName: string }) {
  const Icon = ACTIVITY_ICONS[activity.categorySlug] ?? History;
  const link = activity.link && isSafePublicUrl(activity.link.href) ? activity.link : null;
  const inner = (
    <>
      <time
        dateTime={activity.occurredAt}
        className="shrink-0 font-mono text-[0.625rem] leading-none tracking-[0.1em] text-text-muted uppercase sm:w-[4.5rem] sm:pt-0.5"
      >
        {formatLogDay(activity.occurredAt)}
      </time>
      <span
        aria-hidden="true"
        className="hidden size-8 shrink-0 items-center justify-center rounded-sm border border-border bg-surface-2 text-accent-text sm:inline-flex"
      >
        <Icon className="size-4" strokeWidth={1.6} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
          <span className="font-mono text-[0.625rem] leading-none tracking-[0.1em] text-text-muted uppercase">
            {categoryName}
          </span>
          {activity.isSample ? <Badge variant="sample">Sample</Badge> : null}
        </span>
        <span className="mt-1.5 block text-[0.9375rem] leading-snug font-semibold tracking-[-0.01em] text-balance text-text sm:text-base">
          {activity.title}
        </span>
        {activity.description ? (
          <span className="mt-1 line-clamp-2 block max-w-[62ch] text-sm leading-relaxed text-text-secondary">
            {activity.description}
          </span>
        ) : null}
      </span>
      {link ? (
        <ArrowUpRight
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-text-muted transition-[transform,color] duration-[var(--dur-fast)] ease-[var(--ease-snap-cubic)] group-hover/activity:translate-x-0.5 group-hover/activity:-translate-y-0.5 group-hover/activity:text-accent-text motion-reduce:transform-none"
        />
      ) : null}
    </>
  );

  const rowClassName =
    "group/activity flex items-start gap-3.5 border-b border-border px-4 py-4 last:border-b-0 sm:gap-4 sm:px-5";

  if (!link) {
    return <div className={rowClassName}>{inner}</div>;
  }
  if (isInternalPath(link.href)) {
    return (
      <Link
        href={link.href}
        className={cn(
          rowClassName,
          "transition-colors duration-[var(--dur-fast)] hover:bg-surface-2",
        )}
      >
        {inner}
      </Link>
    );
  }
  return (
    <a
      href={link.href}
      {...externalLinkAttributes(link.href)}
      className={cn(
        rowClassName,
        "transition-colors duration-[var(--dur-fast)] hover:bg-surface-2",
      )}
    >
      {inner}
    </a>
  );
}

/**
 * `05 / ACTIVITY` — a manual developer log. Rows come only from real published
 * Activity records; no commit graph, heatmap, or synthesized live counters.
 */
export function ActivityLog({ activities, categories = [] }: ActivityLogProps) {
  return (
    <section
      id="activity"
      aria-labelledby="activity-title"
      className="container-page section-pad-dense hairline-top"
    >
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
              <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
              05 / Activity
            </p>
            <h2
              id="activity-title"
              className="type-display-sans-1 mt-4 max-w-[12ch] text-balance text-text"
            >
              <AccentText text="Lately, *in public*." />
            </h2>
            <p className="mt-4 max-w-[38ch] text-base leading-relaxed text-text-secondary">
              A running log of what changed in the workspace — new builds, notes, and milestones,
              recorded as they happen.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link
                href="/journal"
                className="group inline-flex min-h-11 items-center gap-1.5 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.08em] text-accent-text uppercase underline-offset-4 hover:underline"
              >
                Journal
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-3.5 transition-transform duration-[var(--dur-fast)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none"
                />
              </Link>
              <Link
                href="/projects"
                className="group inline-flex min-h-11 items-center gap-1.5 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.08em] text-text-muted uppercase underline-offset-4 hover:text-text hover:underline"
              >
                All projects
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-3.5 transition-transform duration-[var(--dur-fast)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none"
                />
              </Link>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8">
          <Panel padding="none" className="overflow-hidden">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-2/60 px-4 py-3 sm:px-5">
              <p className="flex items-center gap-2 font-mono text-[0.625rem] leading-none font-medium tracking-[0.14em] text-text-muted uppercase">
                <History aria-hidden="true" className="size-3.5 text-accent-cyan" />
                Activity / Manual snapshot
              </p>
              <span className="font-mono text-[0.625rem] leading-none tracking-[0.08em] text-text-muted uppercase">
                {activities.length > 0
                  ? `${activities.length} ${activities.length === 1 ? "entry" : "entries"}`
                  : "No entries yet"}
              </span>
            </header>

            {activities.length > 0 ? (
              <ol>
                {activities.map((activity) => (
                  <li key={activity.id}>
                    <ActivityRow
                      activity={activity}
                      categoryName={categoryLabel(categories, activity.categorySlug)}
                    />
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState
                icon={History}
                title="The next log entry is being written"
                description="Published activity records will appear here as the workspace grows. Nothing is synthesized or backfilled."
                className="m-4 border-0 sm:m-5"
              />
            )}
          </Panel>
        </div>
      </div>
    </section>
  );
}
