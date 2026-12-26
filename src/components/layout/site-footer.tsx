import "server-only";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache";
import { SITE_OWNER } from "@/lib/constants";
import { FOOTER_COLUMNS } from "@/config/navigation";
import { getPublicProfile } from "@/features/profile/profile.queries";
import { getPublicSettings } from "@/features/settings/settings.queries";
import { getPublicSocialLinks } from "@/features/social-links/social-link.queries";
import { resolveAvailability } from "@/features/settings/availability";
import { AccentText } from "@/components/shared/accent-text";
import { SocialIcon } from "@/components/shared/social-icon";
import { StatusPill, type StatusKind } from "@/components/ui/badge";
import { Logo } from "@/components/ui/logo";

const availabilityKind: Record<"open" | "limited" | "closed", StatusKind> = {
  open: "open",
  limited: "limited",
  closed: "closed",
};

/**
 * Closing editorial footer (cached). Social/email actions render only when a
 * configured public value exists; nothing falls back to a placeholder link.
 */
export async function SiteFooter() {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.profile, CACHE_TAGS.settings, CACHE_TAGS.socialLinks);

  const [profile, settings, socialLinks] = await Promise.all([
    getPublicProfile(),
    getPublicSettings(),
    getPublicSocialLinks(),
  ]);

  const availability = resolveAvailability(settings);
  const ownerName = profile?.fullName ?? SITE_OWNER;
  const year = new Date().getUTCFullYear();
  const publicEmail = profile?.publicEmail?.trim() || null;
  const footerNote = settings?.footerNote?.trim();

  return (
    <footer className="hairline-top relative mt-auto overflow-hidden">
      <div className="container-page pt-16 pb-12 lg:pt-24 lg:pb-16">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
              <span aria-hidden="true" className="h-px w-6 bg-accent" />
              The next step
            </p>
            <p className="type-display-sans-2 mt-5 max-w-[15ch] text-balance text-text">
              <AccentText text="Let's make something *worth shipping*." />
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              {availability ? (
                <StatusPill status={availabilityKind[availability.status]}>
                  {availability.label}
                </StatusPill>
              ) : null}
              {publicEmail ? (
                <a
                  href={`mailto:${publicEmail}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-border bg-surface-1/70 px-3 font-mono text-[0.6875rem] leading-none tracking-[0.06em] text-text-secondary transition-colors duration-[var(--dur-fast)] hover:border-accent-line hover:text-text"
                >
                  {publicEmail}
                  <ArrowUpRight aria-hidden="true" className="size-3.5 text-accent-text" />
                </a>
              ) : null}
            </div>

            {socialLinks.length > 0 ? (
              <ul className="mt-5 flex flex-wrap items-center gap-1.5" aria-label="Social links">
                {socialLinks.map((social) => (
                  <li key={social.id}>
                    <a
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.label}
                      title={social.label}
                      className="inline-flex size-11 items-center justify-center rounded-full border border-border bg-surface-1/60 text-text-secondary transition-colors duration-[var(--dur-fast)] hover:border-accent-line hover:text-text"
                    >
                      <SocialIcon platform={social.platform} />
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-9 sm:grid-cols-3 lg:col-span-7">
            {FOOTER_COLUMNS.map((column) => (
              <nav key={column.title} aria-label={`Footer — ${column.title}`}>
                <h2 className="font-mono text-[0.6875rem] leading-none font-medium tracking-[0.14em] text-text-muted uppercase">
                  {column.title}
                </h2>
                <ul className="mt-4 flex flex-col gap-1">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="group inline-flex min-h-11 items-center gap-1.5 text-sm text-text-secondary underline decoration-transparent underline-offset-4 transition-colors duration-[var(--dur-fast)] hover:text-text hover:decoration-accent"
                      >
                        {link.label}
                        <ArrowUpRight
                          aria-hidden="true"
                          className="size-3.5 opacity-0 transition-opacity duration-[var(--dur-fast)] group-hover:opacity-100"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>
      </div>

      <div className="hairline-top relative">
        <div className="container-page relative z-10 flex flex-col gap-3 pt-6 pb-28 text-xs leading-relaxed text-text-muted lg:flex-row lg:items-center lg:justify-between lg:pb-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Logo asText />
            <span aria-hidden="true" className="hidden h-4 w-px bg-border-strong sm:block" />
            <span>
              © {year} {ownerName}. All rights reserved.
            </span>
          </div>
          <p className="max-w-[46ch] text-text-muted lg:text-right">
            {footerNote ??
              "Built with Next.js, MongoDB & stubborn attention to detail. Manual snapshot of a workspace in progress."}
          </p>
        </div>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-0 bottom-0 hidden translate-y-[22%] font-sans text-[clamp(5rem,11vw,10rem)] leading-none font-extrabold tracking-[-0.04em] whitespace-nowrap text-text/[0.045] uppercase select-none lg:block"
        >
          ADITYA.DEV
        </span>
      </div>
    </footer>
  );
}
