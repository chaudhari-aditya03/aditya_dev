import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, FileText, Mail, MessagesSquare } from "lucide-react";
import { getPublicProfile } from "@/features/profile/profile.queries";
import { getPublicSettings } from "@/features/settings/settings.queries";
import { getPublicSocialLinks } from "@/features/social-links/social-link.queries";
import { isSafePublicUrl } from "@/lib/url";
import { cn } from "@/lib/utils";
import { SectionHeading } from "@/components/shared/section-heading";
import { WorkspaceIcon } from "@/components/shared/workspace-icon";
import { ContactForm } from "@/components/contact/contact-form";
import { Badge, StatusPill } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EditorialPanel, Panel } from "@/components/ui/panel";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact — Send a note across the desk",
  description:
    "Contact Aditya Bapusaheb Chaudhari. Direct channels appear only when configured; the form always works and returns a delivery reference.",
  path: "/contact",
});

export const instant = false;

export default async function ContactPage() {
  const [profile, settings, socialLinks] = await Promise.all([
    getPublicProfile(),
    getPublicSettings(),
    getPublicSocialLinks(),
  ]);

  const publicEmail = profile?.publicEmail?.trim() || null;
  const resumeUrl =
    profile?.resume.url && isSafePublicUrl(profile.resume.url) ? profile.resume.url : null;
  const visibleSocials = socialLinks.filter((social) => isSafePublicUrl(social.url));
  const hasChannels = Boolean(publicEmail || resumeUrl || visibleSocials.length > 0);
  const availability = settings?.availability ?? null;
  const intro = settings?.contactIntro?.trim() || null;

  const channelRowClass =
    "flex min-h-12 items-center justify-between gap-3 rounded-sm border border-border bg-surface-2 px-4 py-3 text-sm font-medium text-text transition-colors hover:border-accent-line hover:text-accent-text";

  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      <section className="container-page section-pad-dense pb-10 md:pb-14">
        <SectionHeading
          as="h1"
          index="08"
          label="Contact"
          title="Send a note *across the desk*."
          description={
            intro ??
            "Questions, ideas, corrections, or a hello — the form below lands on the same desk as everything else, with a reference you can quote back."
          }
        />
      </section>

      <section aria-label="Contact channels and form" className="container-page pb-20 md:pb-28">
        <div className="grid min-w-0 gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-7">
            <h2 className="font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-text-muted uppercase">
              Write a message
            </h2>
            <div className="mt-6">
              <ContactForm />
            </div>
          </div>

          <aside className="min-w-0 lg:col-span-5" aria-label="Direct channels and availability">
            <div className="space-y-5 lg:sticky lg:top-28">
              {availability ? (
                <EditorialPanel signal padding="md" className="min-w-0">
                  <StatusPill
                    status={availability.status === "closed" ? "closed" : availability.status}
                  >
                    {availability.label}
                  </StatusPill>
                  {availability.note ? (
                    <p className="mt-4 text-sm leading-relaxed text-text-secondary">
                      {availability.note}
                    </p>
                  ) : null}
                  {availability.acceptingCollaborations ? (
                    <Link
                      href="/collaborate"
                      className={buttonStyles({
                        variant: "secondary",
                        size: "md",
                        className: "mt-5",
                      })}
                    >
                      <MessagesSquare aria-hidden="true" className="size-4" />
                      Collaboration invitations
                    </Link>
                  ) : null}
                </EditorialPanel>
              ) : null}

              <Panel padding="md" className="min-w-0">
                <h2 className="font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-text-muted uppercase">
                  Direct channels
                </h2>

                {hasChannels ? (
                  <div className="mt-4 flex flex-col gap-2">
                    {publicEmail ? (
                      <a href={`mailto:${publicEmail}`} className={channelRowClass}>
                        <span className="inline-flex min-w-0 items-center gap-2.5">
                          <Mail aria-hidden="true" className="size-4 shrink-0 text-accent-text" />
                          <span className="truncate">{publicEmail}</span>
                        </span>
                        <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
                      </a>
                    ) : null}

                    {visibleSocials.map((social) => (
                      <a
                        key={social.id}
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={channelRowClass}
                      >
                        <span className="inline-flex min-w-0 items-center gap-2.5">
                          <WorkspaceIcon
                            iconKey={social.iconKey}
                            className="shrink-0 text-accent-text"
                          />
                          <span className="truncate">{social.label}</span>
                        </span>
                        <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
                      </a>
                    ))}

                    {resumeUrl ? (
                      <a
                        href={resumeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={channelRowClass}
                      >
                        <span className="inline-flex min-w-0 items-center gap-2.5">
                          <FileText
                            aria-hidden="true"
                            className="size-4 shrink-0 text-accent-text"
                          />
                          <span className="truncate">{profile?.resume.label || "Résumé"}</span>
                        </span>
                        <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
                      </a>
                    ) : null}
                  </div>
                ) : (
                  <div className="mt-4">
                    <p className="text-sm leading-relaxed text-text-secondary">
                      No direct email or social channels are configured publicly yet — the form on
                      this page is the reliable way to reach the desk, and every message gets a
                      reference.
                    </p>
                    <Badge variant="outline" className="mt-4">
                      Form only — by design, for now
                    </Badge>
                  </div>
                )}

                <p className={cn("mt-4 text-xs leading-relaxed text-text-muted")}>
                  Unconfigured channels stay absent rather than pointing at dead placeholders.
                </p>
              </Panel>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
