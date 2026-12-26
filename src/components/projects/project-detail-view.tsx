import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ExternalLink,
  Code2,
  FolderGit2,
  Layers,
  Send,
} from "lucide-react";
import { categoryLabel, PROJECT_STAGE_BADGES, PROJECT_STAGE_LABELS } from "@/config/labels";
import type { ProjectDetailDTO, ProjectSummaryDTO } from "@/features/projects/project.types";
import { formatLongDate } from "@/lib/format";
import { externalLinkAttributes, isSafePublicUrl } from "@/lib/url";
import { cn } from "@/lib/utils";
import type { ImageRefDTO } from "@/types/common";
import { MarkdownRenderer } from "@/components/markdown/markdown-renderer";
import { AccentText } from "@/components/shared/accent-text";
import { ProjectCard } from "@/components/shared/project-card";
import { SmartImage } from "@/components/shared/smart-image";
import { ProjectGallery } from "@/components/projects/project-gallery";
import { Badge, TechTag } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EditorialPanel, Panel } from "@/components/ui/panel";
import { Notice } from "@/components/ui/notice";

export type RelatedProject = ProjectSummaryDTO & { categoryName: string };

export interface ProjectDetailViewProps {
  project: ProjectDetailDTO;
  categoryName: string;
  related: RelatedProject[];
  nextProject: RelatedProject | null;
}

/** Strip a leading `## Overview` heading so the section header is the only one. */
export function stripLeadingOverviewHeading(markdown: string): string {
  return markdown.replace(/^\s*#{1,3}\s+overview\s*\r?\n+/i, "").trim();
}

function isExternalHttpUrl(value: string | null | undefined): value is string {
  if (!value || !isSafePublicUrl(value)) return false;
  return /^https?:\/\//i.test(value.trim());
}

function DetailHeading({
  id,
  index,
  label,
  title,
}: {
  id: string;
  index: string;
  label: string;
  title: string;
}) {
  return (
    <div className="mb-6">
      <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
        <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
        {index} / {label}
      </p>
      <h2 id={id} className="type-display-sans-2 mt-3 text-balance text-text">
        <AccentText text={title} />
      </h2>
    </div>
  );
}

function Figure({
  image,
  fallbackAlt,
  sizes,
  priority = false,
  aspectClassName = "aspect-[16/10]",
  className,
}: {
  image: ImageRefDTO | null | undefined;
  fallbackAlt: string;
  sizes?: string;
  priority?: boolean;
  aspectClassName?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-md border border-border bg-surface-2",
        className,
      )}
    >
      <SmartImage
        image={image}
        fallbackAlt={fallbackAlt}
        sizes={sizes}
        priority={priority}
        aspectClassName={aspectClassName}
      />
      {image?.isPlaceholder ? (
        <Badge
          variant="placeholder"
          className="absolute top-3 right-3 z-10 h-6 bg-bg/85 backdrop-blur-sm"
        >
          Placeholder mockup
        </Badge>
      ) : null}
    </div>
  );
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
 * Shared presentational case-study view (used by `/projects/[slug]` and later
 * admin draft previews). Renders only populated sections, labels every sample
 * and placeholder asset, and never emits an anchor for an unconfigured link.
 */
export function ProjectDetailView({
  project,
  categoryName,
  related,
  nextProject,
}: ProjectDetailViewProps) {
  const githubUrl = isExternalHttpUrl(project.links.github) ? project.links.github.trim() : null;
  const liveUrl = isExternalHttpUrl(project.links.live) ? project.links.live.trim() : null;
  const overview = stripLeadingOverviewHeading(project.overview);
  const publishedLabel = formatLongDate(project.publishedAt);
  const updatedLabel = formatLongDate(project.updatedAt);
  const hasArchitecture =
    Boolean(project.architecture.summary?.trim()) ||
    Boolean(project.architecture.diagram) ||
    project.architecture.decisions.length > 0;

  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      <article>
        {/* Case-study header */}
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
                  href="/projects"
                  className="rounded-xs transition-colors hover:text-text focus-visible:text-text"
                >
                  Projects
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="min-w-0 truncate text-text-secondary">
                {project.title}
              </li>
            </ol>
          </nav>

          <div className="mt-8 grid min-w-0 gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="min-w-0 lg:col-span-7">
              <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
                <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
                03 / Case Study
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-1.5">
                <Badge variant={PROJECT_STAGE_BADGES[project.stage]}>
                  {PROJECT_STAGE_LABELS[project.stage]}
                </Badge>
                <Badge variant="outline">{categoryName}</Badge>
                {project.isSample ? <Badge variant="sample">Sample</Badge> : null}
                {project.thumbnail?.isPlaceholder ? (
                  <Badge variant="placeholder">Placeholder mockup</Badge>
                ) : null}
              </div>

              <h1 className="type-display-sans-1 mt-5 max-w-[20ch] text-balance text-text">
                {project.title}
              </h1>
              <p className="mt-5 max-w-[60ch] text-body-lg leading-relaxed text-text-secondary">
                {project.summary}
              </p>
              {project.stageNote ? (
                <p className="mt-4 font-mono text-[0.6875rem] leading-relaxed tracking-[0.06em] text-text-muted uppercase">
                  {project.stageNote}
                </p>
              ) : null}

              {project.isSample ? (
                <Notice tone="warning" title="Sample case study" className="mt-6">
                  This entry is illustrative placeholder content pending owner review. Nothing on
                  this page should be read as a verified claim about shipped work.
                </Notice>
              ) : null}
              {project.sanitizedNotice ? (
                <Notice tone="info" title="Sanitized for public view" className="mt-3">
                  {project.sanitizedNotice}
                </Notice>
              ) : null}

              <div className="mt-7 flex flex-wrap items-center gap-3">
                {githubUrl ? (
                  <a
                    href={githubUrl}
                    {...externalLinkAttributes(githubUrl)}
                    className={buttonStyles({ variant: "secondary", size: "md" })}
                  >
                    <Code2 aria-hidden="true" className="size-4" />
                    GitHub repository
                    <ArrowUpRight aria-hidden="true" className="size-4" />
                  </a>
                ) : null}
                {liveUrl ? (
                  <a
                    href={liveUrl}
                    {...externalLinkAttributes(liveUrl)}
                    className={buttonStyles({ variant: "secondary", size: "md" })}
                  >
                    <ExternalLink aria-hidden="true" className="size-4" />
                    Live deployment
                  </a>
                ) : null}
                <Link href="/projects" className={buttonStyles({ variant: "signal", size: "md" })}>
                  <ArrowLeft aria-hidden="true" className="size-4" />
                  All projects
                </Link>
              </div>

              {project.links.repoNote && !githubUrl ? (
                <p className="mt-4 font-mono text-[0.6875rem] leading-relaxed tracking-[0.04em] text-text-muted">
                  {project.links.repoNote}
                </p>
              ) : null}
              {project.links.liveNote && !liveUrl ? (
                <p className="mt-1.5 font-mono text-[0.6875rem] leading-relaxed tracking-[0.04em] text-text-muted">
                  {project.links.liveNote}
                </p>
              ) : null}
            </div>

            <div className="min-w-0 lg:col-span-5">
              <Figure
                image={project.thumbnail}
                fallbackAlt={`${project.title} — case study visual`}
                priority
                sizes="(min-width: 1024px) 40vw, 92vw"
                className="mt-2 lg:mt-12"
              />
            </div>
          </div>
        </header>

        <div className="hairline-top">
          <div className="container-page py-12 md:py-16">
            <div className="grid min-w-0 gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="min-w-0 space-y-16 lg:col-span-8">
                {overview ? (
                  <section aria-labelledby="overview-title">
                    <DetailHeading
                      id="overview-title"
                      index="01"
                      label="Overview"
                      title="What this build *is about*."
                    />
                    <MarkdownRenderer content={overview} />
                  </section>
                ) : null}

                {project.problem || project.solution ? (
                  <section aria-labelledby="problem-title">
                    <DetailHeading
                      id="problem-title"
                      index="02"
                      label="Problem & Solution"
                      title="The problem and *the approach*."
                    />
                    <div className="grid min-w-0 gap-4 md:grid-cols-2">
                      {project.problem ? (
                        <Panel padding="md" className="min-w-0">
                          <h3 className="font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-accent-text uppercase">
                            Problem
                          </h3>
                          <div className="mt-4">
                            <MarkdownRenderer content={project.problem} />
                          </div>
                        </Panel>
                      ) : null}
                      {project.solution ? (
                        <Panel padding="md" className="min-w-0">
                          <h3 className="font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-accent-cyan uppercase">
                            Solution
                          </h3>
                          <div className="mt-4">
                            <MarkdownRenderer content={project.solution} />
                          </div>
                        </Panel>
                      ) : null}
                    </div>
                  </section>
                ) : null}

                {hasArchitecture ? (
                  <section aria-labelledby="architecture-title">
                    <DetailHeading
                      id="architecture-title"
                      index="03"
                      label="Architecture"
                      title="How it's *put together*."
                    />
                    {project.architecture.summary ? (
                      <p className="max-w-[64ch] text-base leading-relaxed text-text-secondary">
                        {project.architecture.summary}
                      </p>
                    ) : null}
                    {project.architecture.diagram ? (
                      <Figure
                        image={project.architecture.diagram}
                        fallbackAlt={`${project.title} — architecture diagram`}
                        className="mt-6"
                      />
                    ) : null}
                    {project.architecture.decisions.length > 0 ? (
                      <ol className="mt-6 space-y-4">
                        {project.architecture.decisions.map((decision, index) => (
                          <li key={decision.title}>
                            <Panel padding="md" className="flex min-w-0 gap-4">
                              <span
                                aria-hidden="true"
                                className="flex size-8 shrink-0 items-center justify-center rounded-xs border border-border bg-surface-2 font-mono text-[0.625rem] tracking-[0.08em] text-accent-text"
                              >
                                {String(index + 1).padStart(2, "0")}
                              </span>
                              <div className="min-w-0">
                                <h3 className="font-sans text-lg leading-snug font-semibold tracking-[-0.01em] text-text">
                                  {decision.title}
                                </h3>
                                <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                                  {decision.body}
                                </p>
                              </div>
                            </Panel>
                          </li>
                        ))}
                      </ol>
                    ) : null}
                  </section>
                ) : null}

                {project.features.length > 0 ? (
                  <section aria-labelledby="features-title">
                    <DetailHeading
                      id="features-title"
                      index="04"
                      label="Key Features"
                      title="What the product *actually does*."
                    />
                    <div className="grid min-w-0 gap-4 md:grid-cols-2">
                      {project.features.map((feature, index) => (
                        <Panel key={feature.title} padding="md" className="min-w-0">
                          <span
                            aria-hidden="true"
                            className="font-mono text-[0.625rem] leading-none tracking-[0.1em] text-accent-text"
                          >
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <h3 className="mt-3 font-sans text-lg leading-snug font-semibold tracking-[-0.01em] text-text">
                            {feature.title}
                          </h3>
                          <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                            {feature.description}
                          </p>
                        </Panel>
                      ))}
                    </div>
                  </section>
                ) : null}

                {project.challenges.length > 0 ? (
                  <section aria-labelledby="challenges-title">
                    <DetailHeading
                      id="challenges-title"
                      index="05"
                      label="Challenges"
                      title="Where it got *interesting*."
                    />
                    <div className="space-y-4">
                      {project.challenges.map((challenge) => (
                        <Panel key={challenge.title} padding="md" className="min-w-0">
                          <h3 className="font-sans text-lg leading-snug font-semibold tracking-[-0.01em] text-text">
                            {challenge.title}
                          </h3>
                          <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-text-secondary">
                            {challenge.description}
                          </p>
                          {challenge.resolution ? (
                            <div className="mt-4 border-l-2 border-accent pl-4">
                              <p className="font-mono text-[0.625rem] leading-none tracking-[0.1em] text-accent-text uppercase">
                                How it was handled
                              </p>
                              <p className="mt-2 max-w-[64ch] text-sm leading-relaxed text-text-secondary">
                                {challenge.resolution}
                              </p>
                            </div>
                          ) : null}
                        </Panel>
                      ))}
                    </div>
                  </section>
                ) : null}

                {project.gallery.length > 0 ? (
                  <section aria-labelledby="gallery-title">
                    <DetailHeading
                      id="gallery-title"
                      index="06"
                      label="Gallery"
                      title="A closer *look*."
                    />
                    <ProjectGallery images={project.gallery} projectTitle={project.title} />
                  </section>
                ) : null}
              </div>

              <aside className="min-w-0 lg:col-span-4" aria-label="Case study facts">
                <div className="space-y-5 lg:sticky lg:top-28">
                  <Panel padding="md" className="min-w-0">
                    <h2 className="flex items-center gap-2 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-text-muted uppercase">
                      <Layers aria-hidden="true" className="size-3.5 text-accent-text" />
                      Fact sheet
                    </h2>
                    <dl className="mt-4">
                      <FactRow label="Category">{categoryName}</FactRow>
                      <FactRow label="Stage">{PROJECT_STAGE_LABELS[project.stage]}</FactRow>
                      {project.role ? <FactRow label="Role">{project.role}</FactRow> : null}
                      {project.year ? <FactRow label="Year">{project.year}</FactRow> : null}
                      {publishedLabel ? (
                        <FactRow label="Published">{publishedLabel}</FactRow>
                      ) : null}
                      {updatedLabel ? <FactRow label="Updated">{updatedLabel}</FactRow> : null}
                    </dl>

                    {project.techStack.length > 0 ? (
                      <div className="mt-5 border-t border-border pt-4">
                        <h3 className="font-mono text-[0.625rem] leading-none tracking-[0.12em] text-text-muted uppercase">
                          Technologies
                        </h3>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {project.techStack.map((tech) => (
                            <TechTag key={tech}>{tech}</TechTag>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {project.tags.length > 0 ? (
                      <div className="mt-5 border-t border-border pt-4">
                        <h3 className="font-mono text-[0.625rem] leading-none tracking-[0.12em] text-text-muted uppercase">
                          Tags
                        </h3>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {project.tags.map((tag) => (
                            <Badge key={tag} variant="outline" className="normal-case">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </Panel>

                  <Panel padding="md" className="min-w-0">
                    <h2 className="font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-text-muted uppercase">
                      Project links
                    </h2>
                    {githubUrl || liveUrl ? (
                      <div className="mt-4 flex flex-col gap-2">
                        {githubUrl ? (
                          <a
                            href={githubUrl}
                            {...externalLinkAttributes(githubUrl)}
                            className="inline-flex min-h-11 items-center justify-between gap-3 rounded-sm border border-border-strong bg-surface-2 px-3.5 text-sm font-medium text-text transition-colors hover:border-accent-line hover:text-accent-text"
                          >
                            <span>Repository</span>
                            <ArrowUpRight aria-hidden="true" className="size-4" />
                          </a>
                        ) : null}
                        {liveUrl ? (
                          <a
                            href={liveUrl}
                            {...externalLinkAttributes(liveUrl)}
                            className="inline-flex min-h-11 items-center justify-between gap-3 rounded-sm border border-border-strong bg-surface-2 px-3.5 text-sm font-medium text-text transition-colors hover:border-accent-line hover:text-accent-text"
                          >
                            <span>Live deployment</span>
                            <ExternalLink aria-hidden="true" className="size-4" />
                          </a>
                        ) : null}
                      </div>
                    ) : (
                      <p className="mt-3 text-sm leading-relaxed text-text-secondary">
                        No public links are configured for this case study yet.
                      </p>
                    )}
                    {project.links.repoNote && !githubUrl ? (
                      <p className="mt-3 font-mono text-[0.625rem] leading-relaxed tracking-[0.04em] text-text-muted">
                        {project.links.repoNote}
                      </p>
                    ) : null}
                    {project.links.liveNote && !liveUrl ? (
                      <p className="mt-2 font-mono text-[0.625rem] leading-relaxed tracking-[0.04em] text-text-muted">
                        {project.links.liveNote}
                      </p>
                    ) : null}
                  </Panel>

                  <EditorialPanel signal padding="md" className="min-w-0">
                    <h2 className="type-display-sans-2 text-balance text-text">
                      <AccentText text="Have a similar *problem*?" />
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-text-secondary">
                      Tell me what you are building and we can scope the smallest useful first
                      version.
                    </p>
                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <Link href="/contact" className={buttonStyles({ size: "md" })}>
                        <Send aria-hidden="true" className="size-4" />
                        Start a conversation
                      </Link>
                      <Link
                        href="/projects"
                        className={buttonStyles({ variant: "signal", size: "md" })}
                      >
                        Browse all work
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
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
                    <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
                    07 / Related Work
                  </p>
                  <h2
                    id="related-title"
                    className="type-display-sans-2 mt-3 text-balance text-text"
                  >
                    <AccentText text="More from the *same bench*." />
                  </h2>
                </div>
                <Link
                  href="/projects"
                  className={buttonStyles({ variant: "secondary", size: "md" })}
                >
                  All projects
                  <ArrowUpRight aria-hidden="true" className="size-4" />
                </Link>
              </div>
              <div className="mt-8 grid min-w-0 grid-cols-1 gap-5 md:grid-cols-12 md:gap-6">
                {related.map((item, index) => (
                  <ProjectCard
                    key={item.id}
                    project={item}
                    categoryName={item.categoryName}
                    index={index + 1}
                    variant="compact"
                    className="md:col-span-6 xl:col-span-4"
                    sizes="(min-width: 1280px) 30vw, (min-width: 768px) 46vw, 100vw"
                  />
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <section className="hairline-top">
          <div className="container-page py-12 md:py-16">
            <EditorialPanel signal className="min-w-0">
              <p className="flex items-center gap-2 font-mono text-[0.6875rem] leading-none tracking-[0.12em] text-text-muted uppercase">
                <FolderGit2 aria-hidden="true" className="size-3.5 text-accent-text" />
                {nextProject ? "Next case study" : "End of the bench"}
              </p>
              {nextProject ? (
                <>
                  <h2 className="mt-4 max-w-[22ch] text-balance text-text">
                    <Link
                      href={`/projects/${nextProject.slug}`}
                      className="type-display-sans-1 group inline-flex items-start gap-3 rounded-xs outline-none focus-visible:underline focus-visible:decoration-accent focus-visible:underline-offset-[6px]"
                    >
                      {nextProject.title}
                      <ArrowRight
                        aria-hidden="true"
                        className="mt-2 size-6 shrink-0 text-accent-text transition-transform duration-[var(--dur-fast)] group-hover:translate-x-1 motion-reduce:transform-none"
                      />
                    </Link>
                  </h2>
                  <p className="mt-4 max-w-[58ch] text-sm leading-relaxed text-text-secondary">
                    {nextProject.summary}
                  </p>
                  <p className="mt-4 font-mono text-[0.6875rem] leading-none tracking-[0.08em] text-text-muted uppercase">
                    {nextProject.categoryName}
                    {nextProject.year ? ` · ${nextProject.year}` : ""}
                    {` · ${PROJECT_STAGE_LABELS[nextProject.stage]}`}
                  </p>
                </>
              ) : (
                <>
                  <h2 className="type-display-sans-1 mt-4 text-balance text-text">
                    <AccentText text="That's the whole *bench* for now." />
                  </h2>
                  <p className="mt-4 max-w-[58ch] text-sm leading-relaxed text-text-secondary">
                    New case studies are published as they pass review. Browse the full index or get
                    in touch about the next build.
                  </p>
                </>
              )}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/projects"
                  className={buttonStyles({ variant: "secondary", size: "md" })}
                >
                  <ArrowLeft aria-hidden="true" className="size-4" />
                  Back to all projects
                </Link>
                <Link href="/contact" className={buttonStyles({ variant: "signal", size: "md" })}>
                  Get in touch
                </Link>
              </div>
            </EditorialPanel>
          </div>
        </section>
      </article>
    </main>
  );
}

/** Helper for callers resolving category labels and related rows. */
export function withCategoryName(
  project: ProjectSummaryDTO,
  categories: ReadonlyArray<{ slug: string; name: string }>,
): RelatedProject {
  return { ...project, categoryName: categoryLabel(categories, project.categorySlug) };
}
