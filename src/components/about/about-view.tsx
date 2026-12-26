import Link from "next/link";
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  FileText,
  GraduationCap,
  Heart,
  Sparkles,
  Target,
} from "lucide-react";
import { formatDateRange } from "@/lib/format";
import { externalLinkAttributes, isSafePublicUrl } from "@/lib/url";
import { resolveAvailability } from "@/features/settings/availability";
import type { AboutData } from "@/features/about/about.service";
import { MarkdownRenderer } from "@/components/markdown/markdown-renderer";
import { AccentText } from "@/components/shared/accent-text";
import { ProfilePlate } from "@/components/shared/profile-plate";
import { SectionHeading } from "@/components/shared/section-heading";
import { JourneyTimeline } from "@/components/home/journey-timeline";
import { TechTag, StatusPill, Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { Panel, EditorialPanel } from "@/components/ui/panel";

function companyLink(name: string, url: string | null) {
  if (isSafePublicUrl(url)) {
    return (
      <a
        href={url}
        {...externalLinkAttributes(url)}
        className="rounded-xs underline decoration-border-strong underline-offset-4 transition-colors hover:text-accent-text hover:decoration-accent"
      >
        {name}
      </a>
    );
  }
  return <span>{name}</span>;
}

/**
 * `/about` — editorial profile, story, journey, education, beliefs,
 * philosophy, goals, interests, and résumé state. Optional sections are
 * omitted when the owner has not supplied content.
 */
export function AboutView({ data }: { data: AboutData }) {
  const { profile, settings, experience, education, skills } = data;
  const availability = resolveAvailability(settings);
  const resumeUrl = isSafePublicUrl(profile?.resume.url) ? profile?.resume.url : null;
  const resumeUpdated = formatDateRange(profile?.resume.updatedAt, null);
  const primaryEducation = education[0] ?? null;
  const location = profile?.location?.trim() || null;
  const publicEmail = profile?.publicEmail?.trim() || null;
  const coreSkills = skills.filter((skill) => skill.isCore).slice(0, 12);

  if (!profile) {
    return (
      <main id="main-content" tabIndex={-1} className="flex-1">
        <section className="container-page section-pad-dense">
          <SectionHeading
            index="01"
            label="About"
            title="The story is being *written*."
            description="Profile content has not been added to the workspace yet."
          />
          <EmptyState
            icon={FileText}
            title="No profile content yet"
            description="Once the profile is saved in the admin workspace, this page will introduce Aditya and the journey behind the work."
            action={
              <Link href="/" className={buttonStyles({ variant: "secondary", size: "md" })}>
                Back to the desk
              </Link>
            }
            className="mt-10"
          />
        </section>
      </main>
    );
  }

  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      {/* 01 / ABOUT — editorial hero */}
      <section aria-labelledby="about-title" className="container-page section-pad-dense">
        <div className="grid min-w-0 gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-7">
            <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
              <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
              01 / About
            </p>
            <h1
              id="about-title"
              className="type-display-sans-1 mt-5 max-w-[16ch] text-balance text-text"
            >
              <AccentText text="Building with intent, *learning in public*." />
            </h1>
            <p className="mt-6 max-w-[58ch] text-body-lg leading-relaxed text-text-secondary">
              {profile.shortBio}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <StatusPill status={availability?.status ?? "closed"}>
                {availability?.label ?? "Availability not set"}
              </StatusPill>
              {location ? (
                <span className="font-mono text-[0.6875rem] leading-none tracking-[0.08em] text-text-muted uppercase">
                  {location}
                </span>
              ) : null}
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/projects" className={buttonStyles({ size: "md" })}>
                Explore projects
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
              <Link href="/contact" className={buttonStyles({ variant: "secondary", size: "md" })}>
                Get in touch
              </Link>
              {resumeUrl ? (
                <a
                  href={resumeUrl}
                  {...externalLinkAttributes(resumeUrl)}
                  className={buttonStyles({ variant: "secondary", size: "md" })}
                >
                  <ArrowDownToLine aria-hidden="true" className="size-4" />
                  {profile.resume.label || "Download résumé"}
                </a>
              ) : null}
            </div>
          </div>

          <div className="min-w-0 lg:col-span-5">
            <EditorialPanel signal className="min-w-0">
              <div className="flex items-start gap-4">
                <ProfilePlate
                  name={profile.fullName}
                  avatarUrl={profile.avatarUrl}
                  size="lg"
                  decorative={false}
                />
                <div className="min-w-0">
                  <p className="font-mono text-[0.625rem] leading-none tracking-[0.12em] text-text-muted uppercase">
                    Profile
                  </p>
                  <p className="mt-2 font-sans text-xl leading-tight font-bold tracking-[-0.02em] text-text">
                    {profile.fullName}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-text-secondary">
                    {profile.role}
                    {profile.company.name ? (
                      <>
                        {" "}
                        <span aria-hidden="true" className="text-text-muted">
                          @
                        </span>{" "}
                        {companyLink(profile.company.name, profile.company.url)}
                      </>
                    ) : null}
                  </p>
                </div>
              </div>

              <dl className="mt-6 grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
                <div className="min-w-0">
                  <dt className="font-mono text-[0.625rem] leading-none tracking-[0.12em] text-text-muted uppercase">
                    Headline
                  </dt>
                  <dd className="mt-1.5 text-sm leading-snug text-text">{profile.headline}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="font-mono text-[0.625rem] leading-none tracking-[0.12em] text-text-muted uppercase">
                    Education
                  </dt>
                  <dd className="mt-1.5 text-sm leading-snug text-text">
                    {primaryEducation
                      ? [primaryEducation.degree, primaryEducation.field]
                          .filter(Boolean)
                          .join(" · ")
                      : "Not added yet"}
                  </dd>
                </div>
                <div className="min-w-0 sm:col-span-2">
                  <dt className="font-mono text-[0.625rem] leading-none tracking-[0.12em] text-text-muted uppercase">
                    Focus
                  </dt>
                  <dd className="mt-1.5 text-sm leading-snug text-text-secondary">
                    {settings?.liveStatus.currentFocus || "Current focus not added yet"}
                  </dd>
                </div>
              </dl>

              {coreSkills.length > 0 ? (
                <div className="mt-5 border-t border-border pt-5">
                  <p className="font-mono text-[0.625rem] leading-none tracking-[0.12em] text-text-muted uppercase">
                    Core toolkit
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {coreSkills.map((skill) => (
                      <TechTag key={skill.id}>{skill.name}</TechTag>
                    ))}
                  </div>
                </div>
              ) : null}
            </EditorialPanel>
          </div>
        </div>
      </section>

      {/* 02 / STORY */}
      <section
        id="story"
        aria-labelledby="story-title"
        className="container-page section-pad-quiet hairline-top"
      >
        <div className="grid min-w-0 gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-4">
            <div className="lg:sticky lg:top-28">
              <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
                <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
                02 / My Story
              </p>
              <h2
                id="story-title"
                className="type-display-sans-1 mt-4 max-w-[12ch] text-balance text-text"
              >
                <AccentText text="The person behind *the work*." />
              </h2>
              {profile.headline ? (
                <p className="mt-4 font-mono text-[0.6875rem] leading-relaxed tracking-[0.08em] text-text-muted uppercase">
                  {profile.headline}
                </p>
              ) : null}
              {profile.pullQuote?.trim() ? (
                <blockquote className="mt-6 border-l-2 border-accent pl-4 font-display text-2xl leading-snug text-text italic">
                  “{profile.pullQuote.trim()}”
                </blockquote>
              ) : null}
            </div>
          </div>
          <div className="min-w-0 lg:col-span-8">
            {profile.story?.trim() ? (
              <div className="prose-workspace max-w-none">
                <MarkdownRenderer content={profile.story} />
              </div>
            ) : (
              <EmptyState
                icon={FileText}
                title="Story not written yet"
                description="The personal story will appear here once it is added to the profile."
              />
            )}
          </div>
        </div>
      </section>

      {/* 03 / JOURNEY */}
      <JourneyTimeline
        profile={profile}
        experience={experience}
        education={[]}
        showAboutLink={false}
        showAchievements
      />

      {/* 04 / EDUCATION */}
      <section
        id="education"
        aria-labelledby="education-title"
        className="container-page section-pad-quiet hairline-top"
      >
        <SectionHeading
          id="education-title"
          index="04"
          label="Education"
          title="Foundations, *formally studied*."
          description="Degrees, coursework, and academic milestones recorded in the workspace."
        />
        {education.length > 0 ? (
          <div className="mt-8 grid min-w-0 gap-5 md:grid-cols-2">
            {education.map((item) => {
              const period = formatDateRange(item.startDate, item.endDate, item.isCurrent);
              const institutionUrl = isSafePublicUrl(item.institutionUrl)
                ? item.institutionUrl
                : null;
              return (
                <Panel key={item.id} padding="md" className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={item.isCurrent ? "accent" : "neutral"}>
                      <GraduationCap aria-hidden="true" className="size-3.5" />
                      {item.isCurrent ? "Current" : "Education"}
                    </Badge>
                    {period ? (
                      <span className="font-mono text-[0.6875rem] leading-none tracking-[0.08em] text-text-muted uppercase">
                        {period}
                      </span>
                    ) : null}
                  </div>
                  <h3 className="mt-3 font-sans text-xl leading-snug font-semibold tracking-[-0.01em] text-text">
                    {item.degree}
                    {item.field ? (
                      <span className="block text-base font-medium text-text-secondary">
                        {item.field}
                      </span>
                    ) : null}
                  </h3>
                  {item.institution ? (
                    <p className="mt-2 text-sm text-text-secondary">
                      {institutionUrl ? (
                        <a
                          href={institutionUrl}
                          {...externalLinkAttributes(institutionUrl)}
                          className="rounded-xs underline decoration-border-strong underline-offset-4 hover:text-accent-text"
                        >
                          {item.institution}
                        </a>
                      ) : (
                        item.institution
                      )}
                      {item.location ? (
                        <span className="text-text-muted"> · {item.location}</span>
                      ) : null}
                    </p>
                  ) : item.location ? (
                    <p className="mt-2 text-sm text-text-muted">{item.location}</p>
                  ) : null}
                  {item.description?.trim() ? (
                    <p className="mt-3 max-w-[62ch] text-sm leading-relaxed text-text-secondary">
                      {item.description.trim()}
                    </p>
                  ) : null}
                  {item.highlights.length > 0 ? (
                    <ul className="mt-4 space-y-1.5 border-t border-border pt-4">
                      {item.highlights.map((highlight) => (
                        <li
                          key={highlight}
                          className="flex items-start gap-2 text-sm leading-relaxed text-text-secondary"
                        >
                          <span
                            aria-hidden="true"
                            className="mt-2 size-1 shrink-0 rounded-full bg-accent"
                          />
                          {highlight}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </Panel>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={GraduationCap}
            title="Education details not added yet"
            description="Institution, degree, and dates will appear here once they are confirmed."
            className="mt-8"
          />
        )}
      </section>

      {/* 05 / BELIEFS */}
      {profile.beliefs.length > 0 ? (
        <section
          id="beliefs"
          aria-labelledby="beliefs-title"
          className="container-page section-pad-quiet hairline-top"
        >
          <SectionHeading
            id="beliefs-title"
            index="05"
            label="Beliefs"
            title="What I believe about *building software*."
            description="Working principles that shape how problems are approached, scoped, and shipped."
          />
          <ul className="mt-8 grid min-w-0 gap-4 md:grid-cols-2">
            {profile.beliefs.map((belief, index) => (
              <li key={belief}>
                <Panel padding="md" className="flex h-full min-w-0 gap-4">
                  <span
                    aria-hidden="true"
                    className="font-mono text-[0.6875rem] leading-none tracking-[0.1em] text-accent-text"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <p className="text-[0.9375rem] leading-relaxed text-text-secondary">{belief}</p>
                </Panel>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* 06 / PHILOSOPHY */}
      {profile.philosophy.length > 0 ? (
        <section
          id="philosophy"
          aria-labelledby="philosophy-title"
          className="container-page section-pad-quiet hairline-top"
        >
          <SectionHeading
            id="philosophy-title"
            index="06"
            label="Development philosophy"
            title="How I approach *the craft*."
            description="The habits and trade-offs behind day-to-day engineering decisions."
          />
          <div className="mt-8 grid min-w-0 gap-5 md:grid-cols-2">
            {profile.philosophy.map((item, index) => (
              <Panel key={item.title} padding="md" className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="flex size-8 items-center justify-center rounded-xs border border-border bg-surface-2 font-mono text-[0.625rem] tracking-[0.08em] text-accent-text"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 className="font-sans text-lg leading-snug font-semibold tracking-[-0.01em] text-text">
                    {item.title}
                  </h3>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-text-secondary">{item.body}</p>
              </Panel>
            ))}
          </div>
        </section>
      ) : null}

      {/* 07 / GOALS + INTERESTS + RESUME */}
      <section
        id="goals"
        aria-labelledby="goals-title"
        className="container-page section-pad-quiet hairline-top"
      >
        <div className="grid min-w-0 gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-7">
            <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
              <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
              07 / Goals &amp; Interests
            </p>
            <h2
              id="goals-title"
              className="type-display-sans-1 mt-4 max-w-[14ch] text-balance text-text"
            >
              <AccentText text="What I'm working *toward*." />
            </h2>

            {profile.goals.length > 0 ? (
              <ol className="mt-7 space-y-4">
                {profile.goals.map((goal, index) => (
                  <li key={goal} className="flex items-start gap-3.5">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border border-accent-line bg-accent-soft font-mono text-[0.625rem] text-accent-text"
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <p className="text-[0.9375rem] leading-relaxed text-text-secondary">{goal}</p>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState
                icon={Target}
                title="Goals are being shaped"
                description="Goals will be shared here once they are written down."
                className="mt-7"
              />
            )}

            {profile.interests.length > 0 ? (
              <div className="mt-8 border-t border-border pt-6">
                <h3 className="flex items-center gap-2 font-mono text-[0.6875rem] leading-none tracking-[0.12em] text-text-muted uppercase">
                  <Heart aria-hidden="true" className="size-3.5 text-accent-text" />
                  Personal interests
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {profile.interests.map((interest) => (
                    <Badge key={interest} variant="outline" className="normal-case">
                      {interest}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="min-w-0 lg:col-span-5">
            <EditorialPanel signal className="min-w-0">
              <div className="flex items-center gap-2.5">
                <FileText aria-hidden="true" className="size-4 text-accent-text" />
                <h2 className="font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-text-muted uppercase">
                  Résumé
                </h2>
              </div>
              {resumeUrl ? (
                <>
                  <p className="mt-4 font-sans text-xl leading-snug font-semibold tracking-[-0.01em] text-text">
                    {profile.resume.label || "Download résumé"}
                  </p>
                  {resumeUpdated ? (
                    <p className="mt-1.5 font-mono text-[0.625rem] leading-none tracking-[0.08em] text-text-muted uppercase">
                      Updated {resumeUpdated}
                    </p>
                  ) : null}
                  <a
                    href={resumeUrl}
                    {...externalLinkAttributes(resumeUrl)}
                    className={buttonStyles({ size: "md", className: "mt-5" })}
                  >
                    <ArrowDownToLine aria-hidden="true" className="size-4" />
                    {profile.resume.label || "Download résumé"}
                  </a>
                </>
              ) : (
                <>
                  <p className="mt-4 font-sans text-lg leading-snug font-semibold tracking-[-0.01em] text-text">
                    Résumé not uploaded yet
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                    A downloadable PDF has not been published. Use the contact form to request a
                    copy, or check back after it is added.
                  </p>
                  <Link
                    href="/contact"
                    className={buttonStyles({
                      variant: "secondary",
                      size: "md",
                      className: "mt-5",
                    })}
                  >
                    Contact me
                    <ArrowUpRight aria-hidden="true" className="size-4" />
                  </Link>
                </>
              )}
            </EditorialPanel>

            {publicEmail ? (
              <Notice tone="info" className="mt-5">
                Prefer email? Reach out at{" "}
                <a
                  href={`mailto:${publicEmail}`}
                  className="rounded-xs underline decoration-border-strong underline-offset-4 hover:text-accent-text"
                >
                  {publicEmail}
                </a>
                .
              </Notice>
            ) : null}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section aria-labelledby="about-cta-title" className="container-page pb-20 md:pb-28">
        <EditorialPanel className="min-w-0 md:flex md:items-center md:justify-between md:gap-8">
          <div className="min-w-0">
            <p className="flex items-center gap-2 font-mono text-[0.6875rem] leading-none tracking-[0.12em] text-text-muted uppercase">
              <Sparkles aria-hidden="true" className="size-3.5 text-accent-text" />
              Next step
            </p>
            <h2 id="about-cta-title" className="type-display-sans-2 mt-3 text-balance text-text">
              <AccentText text="See how the ideas *take shape*." />
            </h2>
            <p className="mt-3 max-w-[52ch] text-sm leading-relaxed text-text-secondary">
              Browse the case studies, try the lab experiments, or start a conversation about a
              project.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3 md:mt-0 md:shrink-0">
            <Link href="/projects" className={buttonStyles({ size: "md" })}>
              View projects
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <Link href="/contact" className={buttonStyles({ variant: "secondary", size: "md" })}>
              Contact
            </Link>
          </div>
        </EditorialPanel>
      </section>
    </main>
  );
}
