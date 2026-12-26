import Link from "next/link";
import { ArrowDown, ArrowUpRight, CalendarDays, Download, MapPin } from "lucide-react";
import Image from "next/image";
import { SITE_OWNER } from "@/lib/constants";
import { formatLogDay } from "@/lib/format";
import { cn } from "@/lib/utils";
import { externalLinkAttributes, isInternalPath, isSafePublicUrl } from "@/lib/url";
import { PROJECT_STAGE_LABELS } from "@/config/labels";
import type { ProfileDTO } from "@/features/profile/profile.service";
import type { SiteSettingsDTO } from "@/features/settings/settings.service";
import { resolveAvailability } from "@/features/settings/availability";
import type { PublicSocialLinkDTO } from "@/features/social-links/social-link.service";
import type { SkillDTO } from "@/features/skills/skill.service";
import type { CategoryDTO } from "@/features/taxonomy/taxonomy.service";
import type { ProjectSummaryDTO } from "@/features/projects/project.types";
import type { NowBuildingDTO } from "@/features/settings/home.service";
import { buildTerminalSnapshot, pickTopSkills } from "@/features/home/terminal";
import { AccentText } from "@/components/shared/accent-text";
import { CopyEmailButton } from "@/components/shared/copy-email-button";
import { ProfilePlate } from "@/components/shared/profile-plate";
import { SocialIcon } from "@/components/shared/social-icon";
import { TerminalWindow } from "@/components/shared/terminal-window";
import { StatusPill, TechTag, type StatusKind } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { DataRow } from "@/components/ui/data-row";

const HERO_HEADLINE = "Building digital experiences that make *ideas useful.*";

const availabilityKind: Record<"open" | "limited" | "closed", StatusKind> = {
  open: "open",
  limited: "limited",
  closed: "closed",
};

function NowBuildingCard({ item, compact }: { item: NowBuildingDTO; compact: boolean }) {
  const isProject = item.kind === "project";
  const inner = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[0.625rem] leading-none font-medium tracking-[0.14em] text-accent-text uppercase">
          Now building
        </p>
        <span
          aria-hidden="true"
          className="h-px flex-1 bg-gradient-to-r from-accent-line to-transparent"
        />
        {isProject ? (
          <span className="font-mono text-[0.625rem] leading-none tracking-[0.08em] text-accent-cyan uppercase">
            {PROJECT_STAGE_LABELS[item.stage]}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 font-mono text-[0.625rem] leading-none tracking-[0.08em] text-text-muted uppercase">
            <CalendarDays aria-hidden="true" className="size-3" />
            {formatLogDay(item.occurredAt)}
          </span>
        )}
      </div>
      <div className={cn("mt-3 flex items-center gap-3", compact && "mt-2")}>
        {isProject && item.thumbnail?.url ? (
          <span className="relative block size-14 shrink-0 overflow-hidden rounded-sm border border-border bg-surface-2">
            <Image
              src={item.thumbnail.url}
              alt={
                item.thumbnail.isPlaceholder
                  ? `Placeholder mockup for ${item.title}`
                  : item.thumbnail.alt || item.title
              }
              fill
              sizes="56px"
              className="object-cover"
            />
          </span>
        ) : null}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm leading-snug font-semibold text-text">
            {item.title}
          </span>
          <span className="mt-0.5 inline-flex items-center gap-1 font-mono text-[0.625rem] leading-none tracking-[0.06em] text-text-muted uppercase">
            {isProject ? "View case" : item.href ? "Open update" : "Activity log"}
            {item.href ? <ArrowUpRight aria-hidden="true" className="size-3 text-accent" /> : null}
          </span>
        </span>
      </div>
    </>
  );

  const className = cn(
    "relative block overflow-hidden rounded-md border border-border bg-surface-1 p-4",
    "before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-accent before:via-accent-line before:to-transparent",
    item.href && "transition-colors duration-[var(--dur-fast)] hover:border-border-strong",
  );

  if (!item.href) {
    return (
      <aside aria-label="Now building" className={className}>
        {inner}
      </aside>
    );
  }
  if (isInternalPath(item.href)) {
    return (
      <Link href={item.href} aria-label={`Now building: ${item.title}`} className={className}>
        {inner}
      </Link>
    );
  }
  return (
    <a
      href={item.href}
      aria-label={`Now building: ${item.title}`}
      className={className}
      {...externalLinkAttributes(item.href)}
    >
      {inner}
    </a>
  );
}

export interface HomeHeroProps {
  profile: ProfileDTO | null;
  settings: SiteSettingsDTO | null;
  socialLinks: PublicSocialLinkDTO[];
  skills: SkillDTO[];
  skillCategories: CategoryDTO[];
  featuredProjects: ProjectSummaryDTO[];
  showcaseProjects: ProjectSummaryDTO[];
  nowBuilding: NowBuildingDTO | null;
}

/**
 * "The Desk" — 7/5 hero. Left: identity, fixed approved headline, dynamic
 * role/stack/bio/CTAs/socials. Right: layered workstation (desk readouts,
 * interactive terminal, verified-only NOW BUILDING micro-card).
 */
export function HomeHero({
  profile,
  settings,
  socialLinks,
  skills,
  skillCategories,
  featuredProjects,
  showcaseProjects,
  nowBuilding,
}: HomeHeroProps) {
  const fullName = profile?.fullName?.trim() || SITE_OWNER;
  const availability = resolveAvailability(settings);
  const availabilityKindValue = availability ? availabilityKind[availability.status] : null;
  const topSkills = pickTopSkills(skills, 4);
  const extraSkillCount = Math.max(0, skills.length - topSkills.length);
  const companyName = profile?.company.name?.trim() || null;
  const companyUrl =
    profile?.company.url && isSafePublicUrl(profile.company.url) ? profile.company.url : null;
  const shortBio = profile?.shortBio?.trim() || null;
  const resumeUrl =
    profile?.resume.url && isSafePublicUrl(profile.resume.url) ? profile.resume.url : null;
  const publicEmail = profile?.publicEmail?.trim() || null;
  const visibleSocials = socialLinks.filter((social) => isSafePublicUrl(social.url));
  const hasSocialRow = visibleSocials.length > 0 || Boolean(publicEmail);
  const currentFocus = settings?.liveStatus.currentFocus?.trim() || null;
  const projectsForTerminal = featuredProjects.length > 0 ? featuredProjects : showcaseProjects;

  const snapshot = buildTerminalSnapshot({
    profile: profile
      ? {
          fullName: profile.fullName,
          headline: profile.headline,
          role: profile.role,
          company: { name: profile.company.name },
          shortBio: profile.shortBio,
          publicEmail: profile.publicEmail,
        }
      : null,
    projects: projectsForTerminal.map((project) => ({
      title: project.title,
      slug: project.slug,
      isSample: project.isSample,
    })),
    skills: skills.map((skill) => ({
      name: skill.name,
      categorySlug: skill.categorySlug,
      isCore: skill.isCore,
    })),
    skillCategories: skillCategories.map((category) => ({
      slug: category.slug,
      name: category.name,
    })),
    contact: {
      publicEmail,
      socials: visibleSocials.map((social) => ({ label: social.label, url: social.url })),
    },
  });

  const deskRows: Array<{ label: string; value: string; hideOnLg?: boolean }> = [];
  if (profile?.role?.trim()) deskRows.push({ label: "Role", value: profile.role.trim() });
  if (currentFocus) deskRows.push({ label: "Focus", value: currentFocus, hideOnLg: true });
  if (topSkills.length > 0) {
    deskRows.push({ label: "Stack", value: topSkills.map((skill) => skill.name).join(" · ") });
  }

  return (
    <section
      aria-labelledby="hero-title"
      className="container-page relative pt-8 pb-14 sm:pt-12 lg:pt-12 lg:pb-20"
    >
      <div className="grid gap-12 lg:grid-cols-12 lg:items-start lg:gap-8">
        {/* Identity column */}
        <div className="min-w-0 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            {availability && availabilityKindValue ? (
              <StatusPill status={availabilityKindValue}>{availability.label}</StatusPill>
            ) : null}
            <div className="flex min-w-0 items-center gap-2.5">
              <ProfilePlate name={fullName} avatarUrl={profile?.avatarUrl ?? null} size="sm" />
              <span className="text-base font-semibold tracking-[-0.01em] text-text">
                {fullName}
              </span>
              {profile?.location?.trim() ? (
                <span className="inline-flex items-center gap-1 text-sm text-text-muted">
                  <MapPin aria-hidden="true" className="size-3.5" />
                  {profile.location.trim()}
                </span>
              ) : null}
            </div>
          </div>

          <h1
            id="hero-title"
            className="type-hero-display mt-6 max-w-[15.5ch] text-balance text-text sm:max-w-[17ch] lg:max-w-[15ch]"
          >
            <AccentText text={HERO_HEADLINE} />
          </h1>

          {profile?.role?.trim() || companyName ? (
            <p className="mt-6 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-base leading-snug font-semibold tracking-[-0.01em] text-text sm:text-[1.0625rem]">
              {profile?.role?.trim() ? <span>{profile.role.trim()}</span> : null}
              {profile?.role?.trim() && companyName ? (
                <span aria-hidden="true" className="text-accent-text">
                  @
                </span>
              ) : null}
              {companyName ? (
                companyUrl ? (
                  <a
                    href={companyUrl}
                    {...externalLinkAttributes(companyUrl)}
                    className="rounded-xs underline decoration-border-strong underline-offset-4 transition-colors duration-[var(--dur-fast)] hover:text-accent-text hover:decoration-accent"
                  >
                    {companyName}
                  </a>
                ) : (
                  <span>{companyName}</span>
                )
              ) : null}
            </p>
          ) : null}

          {topSkills.length > 0 ? (
            <ul aria-label="Core technologies" className="mt-5 flex flex-wrap items-center gap-2">
              {topSkills.map((skill) => (
                <li key={skill.id}>
                  <TechTag className="border border-border px-2.5 py-1.5 text-[0.75rem]">
                    {skill.name}
                  </TechTag>
                </li>
              ))}
              {extraSkillCount > 0 ? (
                <li>
                  <span
                    aria-label={`${extraSkillCount} more technologies in the stack map`}
                    className="inline-flex items-center rounded-xs px-1.5 py-1 font-mono text-[0.6875rem] leading-none tracking-[0.04em] text-text-muted"
                  >
                    +{extraSkillCount}
                  </span>
                </li>
              ) : null}
            </ul>
          ) : null}

          {shortBio ? (
            <p className="mt-6 max-w-[52ch] text-body-lg leading-relaxed text-text-secondary">
              {shortBio}
            </p>
          ) : null}

          <div className="mt-8 flex flex-col gap-3 min-[480px]:flex-row min-[480px]:flex-wrap min-[480px]:items-center">
            <Link
              href="#work"
              className={buttonStyles({
                size: "lg",
                className: "w-full min-[480px]:w-auto",
              })}
            >
              Explore my work
              <ArrowUpRight
                aria-hidden="true"
                className="size-4 transition-transform duration-[var(--dur-fast)] ease-[var(--ease-snap-cubic)] group-hover/button:translate-x-0.5 group-hover/button:-translate-y-0.5 motion-reduce:transform-none"
              />
            </Link>
            <Link
              href="/collaborate"
              className={buttonStyles({
                variant: "secondary",
                size: "lg",
                className: "w-full min-[480px]:w-auto",
              })}
            >
              Let&apos;s collaborate
            </Link>
            {resumeUrl ? (
              <a
                href={resumeUrl}
                {...externalLinkAttributes(resumeUrl)}
                className={buttonStyles({
                  variant: "signal",
                  className: "min-h-11 justify-center gap-1.5",
                })}
              >
                <Download aria-hidden="true" className="size-4" />
                {profile?.resume.label?.trim() || "Download résumé"}
              </a>
            ) : null}
          </div>

          {hasSocialRow ? (
            <div className="mt-8 flex flex-wrap items-center gap-1.5 border-t border-border pt-5">
              {visibleSocials.map((social) => (
                <a
                  key={social.id}
                  href={social.url}
                  aria-label={social.label}
                  title={social.label}
                  {...externalLinkAttributes(social.url)}
                  className="inline-flex size-11 items-center justify-center rounded-full border border-border bg-surface-1/60 text-text-secondary transition-colors duration-[var(--dur-fast)] hover:border-accent-line hover:text-text"
                >
                  <SocialIcon platform={social.platform} />
                </a>
              ))}
              {publicEmail ? <CopyEmailButton email={publicEmail} /> : null}
            </div>
          ) : null}

          <p
            aria-hidden="true"
            className="mt-10 hidden items-center gap-3 font-mono text-[0.625rem] leading-none tracking-[0.14em] text-text-muted uppercase lg:flex"
          >
            <span className="h-px w-10 bg-gradient-to-r from-accent to-transparent" />
            Scroll / 01
            <ArrowDown className="size-3" />
          </p>
        </div>

        {/* Workstation column */}
        <div className="min-w-0 lg:col-span-5">
          {deskRows.length > 0 ? (
            <aside
              aria-label="Workspace readouts"
              className="relative z-0 mx-3 -mb-3 hidden rounded-md border border-border bg-surface-1 px-4 pt-3 pb-8 shadow-panel sm:mx-5 lg:block"
            >
              <p className="flex items-center gap-2 font-mono text-[0.625rem] leading-none font-medium tracking-[0.14em] text-text-muted uppercase">
                <span aria-hidden="true" className="text-accent-cyan">
                  /
                </span>
                Workspace / Readouts
              </p>
              <dl className="mt-1">
                {deskRows.map((row) => (
                  <DataRow
                    key={row.label}
                    label={row.label}
                    value={<span className="line-clamp-2">{row.value}</span>}
                    className={row.hideOnLg ? "hidden xl:flex" : undefined}
                  />
                ))}
              </dl>
            </aside>
          ) : null}

          <div className="relative z-10">
            <TerminalWindow snapshot={snapshot} variant="hero" />
          </div>

          {nowBuilding ? (
            <div className="hidden pt-6 xl:block">
              <div className="ml-auto w-[82%]">
                <NowBuildingCard item={nowBuilding} compact />
              </div>
            </div>
          ) : null}
          {nowBuilding ? (
            <div className="pt-4 xl:hidden">
              <NowBuildingCard item={nowBuilding} compact />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
