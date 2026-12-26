import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Code2,
  ExternalLink,
  FlaskConical,
  Layers,
  PenLine,
} from "lucide-react";
import { isAllowedDemoKey } from "@/config/demo-registry";
import type {
  ExperimentDetailDTO,
  ExperimentSummaryDTO,
} from "@/features/experiments/experiment.types";
import { formatLongDate } from "@/lib/format";
import { externalLinkAttributes, isSafePublicUrl } from "@/lib/url";
import { cn } from "@/lib/utils";
import { MarkdownRenderer } from "@/components/markdown/markdown-renderer";
import { AccentText } from "@/components/shared/accent-text";
import { SmartImage } from "@/components/shared/smart-image";
import { ExperimentCard } from "@/components/lab/experiment-card";
import { ContrastCheck } from "@/components/lab/contrast-check";
import { EasingLab } from "@/components/lab/easing-lab";
import { Badge, TechTag } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EditorialPanel, Panel } from "@/components/ui/panel";
import { Notice } from "@/components/ui/notice";

export type RelatedExperiment = ExperimentSummaryDTO & { categoryName: string };

export interface ExperimentDetailViewProps {
  experiment: ExperimentDetailDTO;
  categoryName: string;
  categories: ReadonlyArray<{ slug: string; name: string }>;
  related: RelatedExperiment[];
}

function isExternalHttpUrl(value: string | null | undefined): value is string {
  if (!value || !isSafePublicUrl(value)) return false;
  return /^https?:\/\//i.test(value.trim());
}

function FactRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border py-3 first:pt-0 last:border-b-0 last:pb-0">
      <dt className="shrink-0 font-mono text-[0.625rem] leading-relaxed tracking-[0.1em] text-text-muted uppercase">
        {label}
      </dt>
      <dd className="min-w-0 text-right text-sm leading-relaxed text-text">{children}</dd>
    </div>
  );
}

/**
 * Shared presentational experiment view. The interactive demo renders only
 * for allow-listed `demoKey` values; the grid-composer sample is honestly a
 * write-up/prototype card (no fake interactivity).
 */
export function ExperimentDetailView({
  experiment,
  categoryName,
  categories,
  related,
}: ExperimentDetailViewProps) {
  const demoKey =
    experiment.demoKey && isAllowedDemoKey(experiment.demoKey) ? experiment.demoKey : null;
  const hasInteractiveDemo = demoKey === "easing-lab" || demoKey === "contrast-check";
  const externalUrl = isExternalHttpUrl(experiment.externalDemoUrl)
    ? experiment.externalDemoUrl.trim()
    : null;
  const repoUrl = isExternalHttpUrl(experiment.repoUrl) ? experiment.repoUrl.trim() : null;
  const publishedLabel = formatLongDate(experiment.publishedAt);
  const updatedLabel = formatLongDate(experiment.updatedAt);

  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      <article>
        <header className="container-page section-pad-dense pb-10 md:pb-14">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-2 font-mono text-[0.6875rem] leading-none tracking-[0.08em] text-text-muted uppercase">
              <li>
                <Link
                  href="/"
                  className="rounded-xs transition-colors hover:text-text focus-visible:text-text"
                >
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link
                  href="/lab"
                  className="rounded-xs transition-colors hover:text-text focus-visible:text-text"
                >
                  Lab
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="min-w-0 truncate text-text-secondary">
                {experiment.title}
              </li>
            </ol>
          </nav>

          <div className="mt-8 grid min-w-0 gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="min-w-0 lg:col-span-7">
              <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
                <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
                04 / Experiment
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-1.5">
                {hasInteractiveDemo ? (
                  <Badge variant="experiment">
                    <FlaskConical aria-hidden="true" className="size-3" />
                    Interactive demo
                  </Badge>
                ) : (
                  <Badge variant="outline">
                    <PenLine aria-hidden="true" className="size-3" />
                    Write-up
                  </Badge>
                )}
                <Badge variant="outline">{categoryName}</Badge>
                {experiment.isSample ? <Badge variant="sample">Sample</Badge> : null}
                {experiment.thumbnail?.isPlaceholder ? (
                  <Badge variant="placeholder">Placeholder mockup</Badge>
                ) : null}
              </div>

              <h1 className="type-display-sans-1 mt-5 max-w-[20ch] text-balance text-text">
                {experiment.title}
              </h1>
              <p className="mt-5 max-w-[60ch] text-body-lg leading-relaxed text-text-secondary">
                {experiment.summary}
              </p>

              {experiment.isSample ? (
                <Notice tone="warning" title="Sample experiment" className="mt-6">
                  This entry is illustrative placeholder content pending owner review. Treat the
                  write-up and demo behaviour as a concept, not a shipped claim.
                </Notice>
              ) : null}

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/lab?tool=experiments"
                  className={buttonStyles({ variant: "signal", size: "md" })}
                >
                  <ArrowLeft aria-hidden="true" className="size-4" />
                  All experiments
                </Link>
                {externalUrl ? (
                  <a
                    href={externalUrl}
                    {...externalLinkAttributes(externalUrl)}
                    className={buttonStyles({ variant: "secondary", size: "md" })}
                  >
                    <ExternalLink aria-hidden="true" className="size-4" />
                    External demo
                  </a>
                ) : null}
                {repoUrl ? (
                  <a
                    href={repoUrl}
                    {...externalLinkAttributes(repoUrl)}
                    className={buttonStyles({ variant: "secondary", size: "md" })}
                  >
                    <Code2 aria-hidden="true" className="size-4" />
                    Repository
                    <ArrowUpRight aria-hidden="true" className="size-4" />
                  </a>
                ) : null}
              </div>
            </div>

            <div className="min-w-0 lg:col-span-5">
              <div className="relative mt-2 overflow-hidden rounded-md border border-border bg-surface-2 lg:mt-12">
                <SmartImage
                  image={experiment.thumbnail}
                  fallbackAlt={`${experiment.title} — experiment visual`}
                  priority
                  sizes="(min-width: 1024px) 40vw, 92vw"
                  aspectClassName="aspect-[16/10]"
                />
                {experiment.thumbnail?.isPlaceholder ? (
                  <Badge
                    variant="placeholder"
                    className="absolute top-3 right-3 z-10 h-6 bg-bg/85 backdrop-blur-sm"
                  >
                    Placeholder mockup
                  </Badge>
                ) : null}
              </div>
            </div>
          </div>
        </header>

        <div className="hairline-top">
          <div className="container-page py-12 md:py-16">
            <div className="grid min-w-0 gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="min-w-0 space-y-16 lg:col-span-8">
                <section aria-labelledby="demo-title">
                  <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
                    <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
                    01 / Demo
                  </p>
                  <h2 id="demo-title" className="type-display-sans-2 mt-3 text-balance text-text">
                    <AccentText
                      text={hasInteractiveDemo ? "Try it *right here*." : "A prototype *write-up*."}
                    />
                  </h2>
                  <div className="mt-6">
                    {demoKey === "easing-lab" ? (
                      <EasingLab />
                    ) : demoKey === "contrast-check" ? (
                      <ContrastCheck />
                    ) : (
                      <Panel padding="md">
                        <p className="flex items-start gap-3 text-sm leading-relaxed text-text-secondary">
                          <PenLine
                            aria-hidden="true"
                            className="mt-0.5 size-4 shrink-0 text-accent-text"
                          />
                          <span>
                            This sample is published as a write-up and prototype card only — there
                            is no live interactive demo yet. The notes below describe what the
                            experiment explores and where its scope ends, so the concept can be
                            judged on its merits before anything is built.
                          </span>
                        </p>
                      </Panel>
                    )}
                  </div>
                </section>

                {experiment.description.trim() ? (
                  <section aria-labelledby="writeup-title">
                    <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
                      <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
                      02 / Write-up
                    </p>
                    <h2
                      id="writeup-title"
                      className="type-display-sans-2 mt-3 text-balance text-text"
                    >
                      <AccentText text="Notes from the *bench*." />
                    </h2>
                    <div className="mt-6">
                      <MarkdownRenderer content={experiment.description} />
                    </div>
                  </section>
                ) : null}
              </div>

              <aside className="min-w-0 lg:col-span-4" aria-label="Experiment facts">
                <div className="space-y-5 lg:sticky lg:top-28">
                  <Panel padding="md" className="min-w-0">
                    <h2 className="flex items-center gap-2 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-text-muted uppercase">
                      <Layers aria-hidden="true" className="size-3.5 text-accent-text" />
                      Fact sheet
                    </h2>
                    <dl className="mt-4">
                      <FactRow label="Category">{categoryName}</FactRow>
                      <FactRow label="Format">
                        {hasInteractiveDemo ? "Interactive demo" : "Write-up / prototype"}
                      </FactRow>
                      {publishedLabel ? (
                        <FactRow label="Published">{publishedLabel}</FactRow>
                      ) : null}
                      {updatedLabel ? <FactRow label="Updated">{updatedLabel}</FactRow> : null}
                    </dl>

                    {experiment.techStack.length > 0 ? (
                      <div className="mt-5 border-t border-border pt-4">
                        <h3 className="font-mono text-[0.625rem] leading-none tracking-[0.12em] text-text-muted uppercase">
                          Technologies
                        </h3>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {experiment.techStack.map((tech) => (
                            <TechTag key={tech}>{tech}</TechTag>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {experiment.tags.length > 0 ? (
                      <div className="mt-5 border-t border-border pt-4">
                        <h3 className="font-mono text-[0.625rem] leading-none tracking-[0.12em] text-text-muted uppercase">
                          Tags
                        </h3>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {experiment.tags.map((tag) => (
                            <Badge key={tag} variant="outline" className="normal-case">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </Panel>

                  <EditorialPanel signal padding="md" className="min-w-0">
                    <h2 className="type-display-sans-2 text-balance text-text">
                      <AccentText text="More from the *lab*." />
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-text-secondary">
                      The terminal, stack explorer, and playground live on the lab index.
                    </p>
                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <Link href="/lab" className={buttonStyles({ size: "md" })}>
                        Open the lab
                      </Link>
                      <Link
                        href="/lab?tool=playground"
                        className={buttonStyles({ variant: "signal", size: "md" })}
                      >
                        Try the playground
                      </Link>
                    </div>
                  </EditorialPanel>
                </div>
              </aside>
            </div>
          </div>
        </div>

        {related.length > 0 ? (
          <section aria-labelledby="related-title" className="hairline-top">
            <div className="container-page section-pad-dense pb-12 md:pb-16">
              <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
                <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
                03 / Related Experiments
              </p>
              <h2 id="related-title" className="type-display-sans-2 mt-3 text-balance text-text">
                <AccentText text="Keep *exploring*." />
              </h2>
              <div className="mt-8 grid min-w-0 grid-cols-1 gap-5 md:grid-cols-12 md:gap-6">
                {related.map((item) => (
                  <ExperimentCard
                    key={item.id}
                    experiment={item}
                    categories={categories}
                    className="md:col-span-6 xl:col-span-4"
                  />
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <section className="hairline-top">
          <div className="container-page py-12 md:py-16">
            <EditorialPanel signal className={cn("min-w-0")}>
              <p className="font-mono text-[0.6875rem] leading-none tracking-[0.12em] text-text-muted uppercase">
                End of this experiment
              </p>
              <h2 className="type-display-sans-1 mt-4 text-balance text-text">
                <AccentText text="Back to the *workbench*." />
              </h2>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/lab?tool=experiments"
                  className={buttonStyles({ variant: "secondary", size: "md" })}
                >
                  <ArrowLeft aria-hidden="true" className="size-4" />
                  All experiments
                </Link>
                <Link href="/contact" className={buttonStyles({ variant: "signal", size: "md" })}>
                  Discuss an idea
                </Link>
              </div>
            </EditorialPanel>
          </div>
        </section>
      </article>
    </main>
  );
}
