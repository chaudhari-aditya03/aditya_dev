import Link from "next/link";
import { ArrowUpRight, BookOpen, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DIFFICULTY_LABELS,
  LEARNING_KIND_BADGES,
  LEARNING_KIND_LABELS,
  categoryLabel,
} from "@/config/labels";
import type { LearningResourceSummaryDTO } from "@/features/learning/learning.types";
import type { ExperimentSummaryDTO } from "@/features/experiments/experiment.types";
import type { SiteSettingsDTO } from "@/features/settings/settings.service";
import type { CategoryDTO } from "@/features/taxonomy/taxonomy.service";
import { SectionHeading } from "@/components/shared/section-heading";
import { BentoCell, BentoGrid } from "@/components/shared/bento";
import { ExperimentCard } from "@/components/shared/experiment-card";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export interface LearningExperimentsProps {
  learningResources: LearningResourceSummaryDTO[];
  experiments: ExperimentSummaryDTO[];
  settings: SiteSettingsDTO | null;
  categories: {
    learning: CategoryDTO[];
    experiments: CategoryDTO[];
  };
}

function pickLearningItems(resources: LearningResourceSummaryDTO[]): LearningResourceSummaryDTO[] {
  const featured = resources.filter((resource) => resource.featured);
  const rest = resources.filter((resource) => !resource.featured);
  return [...featured, ...rest].slice(0, 3);
}

/**
 * `04 / CURRENT SIGNAL` — mixed bento: learning rows (7 cols) beside stacked
 * experiment cards (5 cols). Violet appears only on experiment cards; empty
 * sides collapse without leaving holes and both-empty falls back to a notice.
 */
export function LearningExperiments({
  learningResources,
  experiments,
  settings,
  categories,
}: LearningExperimentsProps) {
  const picks = pickLearningItems(learningResources);
  const exploring = (settings?.liveStatus.exploring ?? []).filter((item) => item.trim().length > 0);
  const hasLearning = picks.length > 0;
  const hasExploringOnly = !hasLearning && exploring.length > 0;
  const hasExperiments = experiments.length > 0;
  const hasAnything = hasLearning || hasExploringOnly || hasExperiments;

  const headingAction = hasExperiments ? (
    <Link
      href="/lab"
      className={buttonStyles({ variant: "signal", className: "min-h-11 gap-1.5 text-sm" })}
    >
      Open the lab
      <ArrowUpRight aria-hidden="true" className="size-4" />
    </Link>
  ) : (
    <Link
      href="/learning"
      className={buttonStyles({ variant: "signal", className: "min-h-11 gap-1.5 text-sm" })}
    >
      Learning hub
      <ArrowUpRight aria-hidden="true" className="size-4" />
    </Link>
  );

  const learningSpan = hasExperiments ? 7 : 12;

  return (
    <section
      id="signal"
      aria-labelledby="signal-title"
      className="container-page section-pad-dense hairline-top"
    >
      <SectionHeading
        id="signal-title"
        index="04"
        label="Current Signal"
        title="Learning in public, *shipping experiments*."
        action={headingAction}
      />

      {hasAnything ? (
        <BentoGrid className="mt-10">
          {hasLearning ? (
            <BentoCell
              span={learningSpan}
              label="Learning / In progress"
              status={
                <Link
                  href="/learning"
                  className="font-mono text-[0.625rem] leading-none tracking-[0.08em] text-text-muted uppercase underline-offset-4 hover:text-accent-text hover:underline"
                >
                  Learning hub ↗
                </Link>
              }
            >
              <ul className="flex flex-col">
                {picks.map((resource, index) => {
                  const isLead = index === 0;
                  const categoryName = categoryLabel(categories.learning, resource.categorySlug);
                  return (
                    <li key={resource.id} className="border-b border-border last:border-b-0">
                      <Link
                        href={`/learning/${resource.slug}`}
                        className="group flex min-h-11 items-start gap-4 rounded-sm py-4 first:pt-0 last:pb-0 focus-visible:outline-offset-4"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-1.5">
                            <Badge variant={LEARNING_KIND_BADGES[resource.kind]}>
                              {LEARNING_KIND_LABELS[resource.kind]}
                            </Badge>
                            <Badge variant="outline">
                              {DIFFICULTY_LABELS[resource.difficulty]}
                            </Badge>
                            <span className="font-mono text-[0.6875rem] leading-none tracking-[0.06em] text-accent-cyan">
                              {resource.estimatedReadMinutes} min read
                            </span>
                            <span className="font-mono text-[0.625rem] leading-none tracking-[0.08em] text-text-muted uppercase">
                              {categoryName}
                            </span>
                          </span>
                          <span
                            className={cn(
                              "mt-2.5 block text-balance text-text transition-colors duration-[var(--dur-fast)] group-hover:text-accent-text",
                              isLead
                                ? "text-xl leading-snug font-bold tracking-[-0.02em] sm:text-2xl"
                                : "text-base leading-snug font-semibold tracking-[-0.01em] sm:text-[1.0625rem]",
                            )}
                          >
                            <span className="underline decoration-transparent underline-offset-4 transition-[text-decoration-color] group-hover:decoration-accent">
                              {resource.title}
                            </span>
                          </span>
                          {isLead && resource.summary ? (
                            <span className="mt-1.5 line-clamp-2 block max-w-[62ch] text-sm leading-relaxed text-text-secondary">
                              {resource.summary}
                            </span>
                          ) : null}
                        </span>
                        <ArrowUpRight
                          aria-hidden="true"
                          className="mt-1 size-4 shrink-0 text-text-muted transition-[transform,color] duration-[var(--dur-fast)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-text motion-reduce:transform-none"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </BentoCell>
          ) : null}

          {hasExploringOnly ? (
            <BentoCell
              span={learningSpan}
              label="Currently exploring"
              status={
                <span className="font-mono text-[0.625rem] leading-none tracking-[0.08em] text-accent-cyan uppercase">
                  From the workspace
                </span>
              }
            >
              <p className="flex items-center gap-2 text-sm leading-relaxed text-text-secondary">
                <Sparkles aria-hidden="true" className="size-4 shrink-0 text-accent-text" />
                Topics on the desk right now — published notes will appear here as they are written.
              </p>
              <ul className="mt-4 flex flex-wrap gap-2" aria-label="Currently exploring topics">
                {exploring.map((topic) => (
                  <li
                    key={topic}
                    className="inline-flex items-center rounded-xs border border-border bg-surface-2 px-2.5 py-1.5 font-mono text-[0.6875rem] leading-none text-text-secondary"
                  >
                    {topic}
                  </li>
                ))}
              </ul>
            </BentoCell>
          ) : null}

          {hasExperiments ? (
            <BentoCell
              span={hasLearning || hasExploringOnly ? 5 : 12}
              label="Experiments / Lab"
              tone="violet"
              status={
                <span className="font-mono text-[0.625rem] leading-none tracking-[0.08em] text-accent-violet uppercase">
                  Prototypes
                </span>
              }
            >
              <div
                className={cn(
                  "grid gap-4",
                  hasLearning || hasExploringOnly ? "grid-cols-1" : "sm:grid-cols-2",
                )}
              >
                {experiments.slice(0, hasLearning || hasExploringOnly ? 3 : 4).map((experiment) => (
                  <ExperimentCard
                    key={experiment.id}
                    experiment={experiment}
                    categoryName={categoryLabel(categories.experiments, experiment.categorySlug)}
                  />
                ))}
              </div>
            </BentoCell>
          ) : null}
        </BentoGrid>
      ) : (
        <EmptyState
          icon={BookOpen}
          title="The learning signal is warming up"
          description="Published notes, roadmaps, and lab experiments will appear here as they are added to the workspace."
          action={
            <Link href="/learning" className={buttonStyles({ variant: "secondary", size: "md" })}>
              <BookOpen aria-hidden="true" className="size-4" />
              Visit the learning hub
            </Link>
          }
          className="mt-10"
        />
      )}
    </section>
  );
}
