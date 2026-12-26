import Link from "next/link";
import { ArrowUpRight, Briefcase, GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateRange } from "@/lib/format";
import { externalLinkAttributes, isSafePublicUrl } from "@/lib/url";
import type { ProfileDTO } from "@/features/profile/profile.service";
import type { ExperienceDTO } from "@/features/experience/experience.service";
import type { EducationDTO } from "@/features/education/education.service";
import { AccentText } from "@/components/shared/accent-text";
import { ProfilePlate } from "@/components/shared/profile-plate";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { TechTag } from "@/components/ui/badge";

export interface JourneyTimelineProps {
  profile: ProfileDTO | null;
  experience: ExperienceDTO[];
  education: EducationDTO[];
  /** Compact home variant vs. full `/about` timeline. */
  compact?: boolean;
  /** Hide the "More about me" link when already on `/about`. */
  showAboutLink?: boolean;
  /** Account for achievements/highlights from owner-entered records. */
  showAchievements?: boolean;
}

interface TimelineEntry {
  id: string;
  kind: "experience" | "education";
  period: string | null;
  title: string;
  organization: string | null;
  organizationUrl: string | null;
  location: string | null;
  description: string | null;
  skills: string[];
  highlights: string[];
  isCurrent: boolean;
}

function experienceEntries(items: ExperienceDTO[]): TimelineEntry[] {
  return [...items]
    .sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent) || a.order - b.order)
    .map((item) => ({
      id: `exp-${item.id}`,
      kind: "experience" as const,
      period: formatDateRange(item.startDate, item.endDate, item.isCurrent),
      title: item.role,
      organization: item.company,
      organizationUrl: isSafePublicUrl(item.companyUrl) ? item.companyUrl : null,
      location: item.location,
      description: item.summary?.trim() || item.description?.trim() || null,
      skills: item.skills,
      highlights: item.achievements ?? [],
      isCurrent: item.isCurrent,
    }));
}

function educationEntries(items: EducationDTO[]): TimelineEntry[] {
  return [...items]
    .sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent) || a.order - b.order)
    .map((item) => ({
      id: `edu-${item.id}`,
      kind: "education" as const,
      period: formatDateRange(item.startDate, item.endDate, item.isCurrent),
      title: item.degree,
      organization: item.institution,
      organizationUrl: isSafePublicUrl(item.institutionUrl) ? item.institutionUrl : null,
      location: item.location,
      description:
        [item.description?.trim(), item.field?.trim() ? `Field: ${item.field.trim()}` : null]
          .filter(Boolean)
          .join(" ") || null,
      skills: [],
      highlights: item.highlights ?? [],
      isCurrent: item.isCurrent,
    }));
}

/**
 * `02 / JOURNEY` — quiet editorial two-column band. Built from real Experience
 * and Education records; missing dates/organizations are omitted, never filled.
 */
export function JourneyTimeline({
  profile,
  experience,
  education,
  compact = false,
  showAboutLink = true,
  showAchievements = false,
}: JourneyTimelineProps) {
  const experienceList = experienceEntries(experience);
  const educationList = educationEntries(education);
  const entries = compact
    ? [...experienceList, ...educationList]
    : [...experienceList, ...educationList];

  const currentExperience = experience.find((item) => item.isCurrent) ?? experience[0] ?? null;
  const currentPeriod = currentExperience
    ? formatDateRange(
        currentExperience.startDate,
        currentExperience.endDate,
        currentExperience.isCurrent,
      )
    : null;
  const currentCompanyUrl =
    currentExperience && isSafePublicUrl(currentExperience.companyUrl)
      ? currentExperience.companyUrl
      : null;

  return (
    <section
      id="journey"
      aria-labelledby="journey-title"
      className="container-page section-pad-quiet hairline-top"
    >
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
              <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
              02 / Journey
            </p>
            <h2
              id="journey-title"
              className="type-display-sans-1 mt-4 max-w-[13ch] text-balance text-text"
            >
              <AccentText text="Where I've worked & *studied*." />
            </h2>
            {profile?.journeyIntro?.trim() ? (
              <p className="mt-4 max-w-[42ch] text-body-lg text-text-secondary">
                {profile.journeyIntro.trim()}
              </p>
            ) : null}

            {currentExperience ? (
              <div className="mt-7 rounded-md border border-border bg-surface-1 p-5">
                <div className="flex items-start gap-3">
                  <ProfilePlate
                    name={profile?.fullName ?? currentExperience.company}
                    avatarUrl={profile?.avatarUrl ?? null}
                    size="md"
                  />
                  <div className="min-w-0">
                    <p className="font-mono text-[0.625rem] leading-none tracking-[0.12em] text-accent-text uppercase">
                      Current role
                    </p>
                    <p className="mt-2 text-base leading-snug font-semibold tracking-[-0.01em] text-text">
                      {currentExperience.role}
                    </p>
                    <p className="mt-0.5 text-sm text-text-secondary">
                      {currentCompanyUrl ? (
                        <a
                          href={currentCompanyUrl}
                          {...externalLinkAttributes(currentCompanyUrl)}
                          className="rounded-xs underline decoration-border-strong underline-offset-4 hover:text-accent-text hover:decoration-accent"
                        >
                          {currentExperience.company}
                        </a>
                      ) : (
                        currentExperience.company
                      )}
                    </p>
                    {currentPeriod || currentExperience.location ? (
                      <p className="mt-2 flex flex-wrap items-center gap-x-2 font-mono text-[0.6875rem] leading-none tracking-[0.06em] text-text-muted uppercase">
                        {currentPeriod ? <span>{currentPeriod}</span> : null}
                        {currentPeriod && currentExperience.location ? (
                          <span aria-hidden="true">·</span>
                        ) : null}
                        {currentExperience.location ? (
                          <span>{currentExperience.location}</span>
                        ) : null}
                      </p>
                    ) : null}
                  </div>
                </div>
                {currentExperience.summary?.trim() ? (
                  <p className="mt-4 text-sm leading-relaxed text-text-secondary">
                    {currentExperience.summary.trim()}
                  </p>
                ) : null}
              </div>
            ) : null}

            {showAboutLink ? (
              <Link
                href="/about"
                className={buttonStyles({
                  variant: "signal",
                  className: "mt-5 min-h-11 gap-1.5 text-sm",
                })}
              >
                More about me
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            ) : null}
          </div>
        </div>

        <div className="lg:col-span-7">
          {entries.length > 0 ? (
            <ol className="relative">
              {entries.map((entry) => {
                const Icon = entry.kind === "experience" ? Briefcase : GraduationCap;
                return (
                  <li key={entry.id} className="relative flex gap-4 pb-7 last:pb-0 sm:gap-5">
                    <div aria-hidden="true" className="relative flex w-4 shrink-0 justify-center">
                      <span className="absolute inset-y-0 w-px bg-border" />
                      <span
                        className={cn(
                          "relative z-10 mt-1.5 rounded-full",
                          entry.isCurrent
                            ? "size-2.5 bg-accent shadow-[0_0_0_4px_var(--accent-soft)]"
                            : "size-2 border border-border-strong bg-surface-2",
                        )}
                      />
                    </div>
                    <div className="min-w-0 flex-1 border-b border-border pb-7 last:border-b-0 last:pb-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                        {entry.period ? (
                          <span className="font-mono text-[0.6875rem] leading-none tracking-[0.1em] text-text-muted uppercase">
                            {entry.period}
                          </span>
                        ) : null}
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-xs border px-1.5 py-1 font-mono text-[0.625rem] leading-none tracking-[0.08em] uppercase",
                            entry.kind === "experience"
                              ? "border-border bg-surface-2 text-text-secondary"
                              : "border-border bg-surface-2 text-text-muted",
                          )}
                        >
                          <Icon aria-hidden="true" className="size-3" />
                          {entry.kind === "experience" ? "Experience" : "Education"}
                        </span>
                      </div>
                      <h3 className="mt-3 text-[1.0625rem] leading-snug font-semibold tracking-[-0.01em] text-text sm:text-lg">
                        {entry.title}
                      </h3>
                      {entry.organization ? (
                        <p className="mt-1 text-sm text-text-secondary">
                          {entry.organizationUrl ? (
                            <a
                              href={entry.organizationUrl}
                              {...externalLinkAttributes(entry.organizationUrl)}
                              className="rounded-xs underline decoration-border-strong underline-offset-4 hover:text-accent-text hover:decoration-accent"
                            >
                              {entry.organization}
                            </a>
                          ) : (
                            entry.organization
                          )}
                          {entry.location ? (
                            <span className="text-text-muted"> · {entry.location}</span>
                          ) : null}
                        </p>
                      ) : entry.location ? (
                        <p className="mt-1 text-sm text-text-muted">{entry.location}</p>
                      ) : null}
                      {entry.description ? (
                        <p className="mt-2.5 max-w-[62ch] text-sm leading-relaxed text-text-secondary">
                          {entry.description}
                        </p>
                      ) : null}
                      {showAchievements && entry.highlights.length > 0 ? (
                        <ul className="mt-3 space-y-1.5">
                          {entry.highlights.map((highlight) => (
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
                      {entry.skills.length > 0 ? (
                        <div className="mt-3.5 flex flex-wrap gap-1.5">
                          {entry.skills.slice(0, 3).map((skill) => (
                            <TechTag key={skill}>{skill}</TechTag>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <EmptyState
              icon={GraduationCap}
              title="The timeline is being written"
              description="Experience and education entries will appear here once they are added to the workspace."
              action={
                <Link href="/about" className={buttonStyles({ variant: "secondary", size: "md" })}>
                  Read the story
                </Link>
              }
            />
          )}
        </div>
      </div>
    </section>
  );
}
