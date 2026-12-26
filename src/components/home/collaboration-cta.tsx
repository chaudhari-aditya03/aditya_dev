import Link from "next/link";
import { ArrowRight, ArrowUpRight, Handshake, Terminal } from "lucide-react";
import { cn } from "@/lib/utils";
import { categoryLabel, OPPORTUNITY_PROGRESS_LABELS } from "@/config/labels";
import type { SiteSettingsDTO } from "@/features/settings/settings.service";
import { resolveAvailability } from "@/features/settings/availability";
import type { AvailabilityView } from "@/features/settings/availability";
import type { CollaborationOpportunityDTO } from "@/features/collaboration/collaboration.types";
import type { CategoryDTO } from "@/features/taxonomy/taxonomy.service";
import { AccentText } from "@/components/shared/accent-text";
import { StatusPill, type StatusKind } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { EditorialPanel } from "@/components/ui/panel";

export interface CollaborationCtaProps {
  settings: SiteSettingsDTO | null;
  opportunities: CollaborationOpportunityDTO[];
  categories: CategoryDTO[];
  availability?: AvailabilityView | null;
}

const availabilityKind: Record<"open" | "limited" | "closed", StatusKind> = {
  open: "open",
  limited: "limited",
  closed: "closed",
};

/**
 * `07 / COLLABORATE` — the homepage close. One wide editorial panel with a
 * restrained lime wash; the dark command strip lists real published
 * collaboration opportunities (or an honest note when none exist).
 */
export function CollaborationCta({
  settings,
  opportunities,
  categories,
  availability,
}: CollaborationCtaProps) {
  const resolvedAvailability = availability ?? resolveAvailability(settings);
  const cta = settings?.collaborationCta;
  const heading = cta?.heading?.trim() || "Have an idea? Let's build something *useful*.";
  const body =
    cta?.body?.trim() ||
    "Share what you want to build and how you'd like to collaborate. Thoughtful requests are easier to answer than one-line messages.";
  const primaryLabel = cta?.primaryLabel?.trim() || "Start a collaboration";
  const secondaryLabel = cta?.secondaryLabel?.trim() || "See how I can work with you";
  const visibleOpportunities = opportunities.slice(0, 4);

  return (
    <section
      id="collaborate"
      aria-labelledby="collaboration-title"
      className="container-page section-pad-quiet hairline-top"
    >
      <EditorialPanel
        ticks
        signal
        className="relative overflow-hidden bg-surface-1 p-6 sm:p-8 md:p-10 lg:p-14"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -bottom-32 size-[28rem] rounded-full bg-[radial-gradient(circle_at_center,var(--accent-soft),transparent_68%)] opacity-80"
        />

        <div className="relative grid min-w-0 gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3">
              <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
                <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
                07 / Collaborate
              </p>
              {resolvedAvailability ? (
                <StatusPill status={availabilityKind[resolvedAvailability.status]}>
                  {resolvedAvailability.compactLabel}
                </StatusPill>
              ) : null}
            </div>

            <h2
              id="collaboration-title"
              className="type-display-sans-1 mt-5 max-w-[15ch] text-balance text-text"
            >
              <AccentText text={heading} />
            </h2>

            <p className="mt-5 max-w-[48ch] text-base leading-relaxed text-text-secondary sm:text-body-lg">
              {body}
            </p>

            <div className="mt-8 flex flex-col gap-3 min-[480px]:flex-row min-[480px]:flex-wrap min-[480px]:items-center">
              <Link
                href="/collaborate"
                className={buttonStyles({
                  size: "lg",
                  className: "w-full min-[480px]:w-auto",
                })}
              >
                {primaryLabel}
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 transition-transform duration-[var(--dur-fast)] group-hover/button:translate-x-[3px] motion-reduce:transform-none"
                />
              </Link>
              <Link
                href="/collaborate#ways"
                className={buttonStyles({
                  variant: "secondary",
                  className: "min-h-11 w-full min-[480px]:w-auto",
                })}
              >
                {secondaryLabel}
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-5">
            <div className="overflow-hidden rounded-[14px] border border-terminal-border bg-terminal text-terminal-text shadow-panel">
              <header className="flex items-center gap-2.5 border-b border-terminal-border px-4 py-3">
                <Terminal aria-hidden="true" className="size-3.5 text-terminal-data" />
                <p className="font-mono text-[0.625rem] leading-none font-medium tracking-[0.14em] text-terminal-muted uppercase">
                  Collaborate / Ways
                </p>
                <span className="ml-auto font-mono text-[0.625rem] leading-none tracking-[0.08em] text-terminal-muted uppercase">
                  Manual snapshot
                </span>
              </header>

              {visibleOpportunities.length > 0 ? (
                <ul className="divide-y divide-terminal-border">
                  {visibleOpportunities.map((opportunity, index) => (
                    <li key={opportunity.id}>
                      <Link
                        href="/collaborate#ways"
                        className="group flex items-start gap-3 px-4 py-3.5 transition-colors duration-[var(--dur-fast)] hover:bg-white/[0.04]"
                      >
                        <span className="mt-0.5 font-mono text-[0.625rem] leading-none text-terminal-data">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm leading-snug font-semibold text-terminal-text">
                            {opportunity.title}
                          </span>
                          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[0.625rem] leading-none tracking-[0.06em] text-terminal-muted uppercase">
                            {categoryLabel(categories, opportunity.categorySlug)}
                            <span aria-hidden="true">·</span>
                            {OPPORTUNITY_PROGRESS_LABELS[opportunity.progress]}
                            {opportunity.isSample ? (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-terminal-warning">Sample</span>
                              </>
                            ) : null}
                          </span>
                        </span>
                        <ArrowUpRight
                          aria-hidden="true"
                          className="mt-0.5 size-3.5 shrink-0 text-terminal-muted transition-[transform,color] duration-[var(--dur-fast)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-text motion-reduce:transform-none"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="px-4 py-8">
                  <EmptyState
                    icon={Handshake}
                    title="No open collaboration formats listed"
                    description="Opportunity notes are being written. The collaboration form is still the direct way to start a conversation."
                    className="border-0 bg-transparent px-2 py-4"
                  />
                </div>
              )}

              <div
                className={cn(
                  "flex flex-wrap items-center gap-x-1.5 border-t border-terminal-border px-4 py-3.5 font-mono text-[0.75rem] leading-none",
                )}
              >
                <span aria-hidden="true" className="text-accent">
                  $
                </span>
                <span className="text-terminal-text">start</span>
                <span className="text-terminal-data">--collaboration</span>
                <span
                  aria-hidden="true"
                  className="ml-1 inline-block h-3.5 w-1.5 animate-caret-blink bg-accent-cyan motion-reduce:animate-none"
                />
              </div>
            </div>
          </div>
        </div>
      </EditorialPanel>
    </section>
  );
}
