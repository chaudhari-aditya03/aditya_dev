"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { ALL_PAGE_LINKS, MOBILE_DOCK_ITEMS, PRIMARY_NAV, isRouteActive } from "@/config/navigation";
import type { AvailabilityView } from "@/features/settings/availability";
import { CommandPaletteTrigger } from "@/components/layout/command-palette";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { NavIcon } from "@/components/shared/nav-icon";
import { StatusPill, type StatusKind } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/utils";

export interface SiteHeaderProfile {
  fullName: string;
  avatarUrl: string | null;
}

export interface SiteHeaderViewProps {
  profile: SiteHeaderProfile | null;
  availability: AvailabilityView | null;
}

const availabilityStatusKind: Record<AvailabilityView["status"], StatusKind> = {
  open: "open",
  limited: "limited",
  closed: "closed",
};

function AvailabilityDot({ availability }: { availability: AvailabilityView }) {
  const kind = availabilityStatusKind[availability.status];
  return (
    <span
      role="img"
      aria-label={availability.label}
      title={availability.label}
      className="inline-flex size-11 shrink-0 items-center justify-center"
    >
      <span className="relative flex size-2">
        {kind === "open" ? (
          <span
            aria-hidden="true"
            className="absolute inline-flex size-full animate-pulse-dot rounded-full bg-accent motion-reduce:hidden"
          />
        ) : null}
        <span
          aria-hidden="true"
          className={cn(
            "relative inline-flex size-2 rounded-full",
            kind === "open" && "bg-accent",
            kind === "limited" && "bg-warning",
            kind === "closed" && "bg-text-faint",
          )}
        />
      </span>
    </span>
  );
}

/**
 * Public shell chrome (client): desktop floating glass pill, mobile top bar,
 * mobile dock, and the mobile menu sheet. All data arrives precomputed.
 */
export function SiteHeaderView({ profile, availability }: SiteHeaderViewProps) {
  const pathname = usePathname() ?? "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const availabilityKind = availability ? availabilityStatusKind[availability.status] : null;

  return (
    <>
      {/* Desktop floating glass pill */}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-50 hidden justify-center px-4 lg:flex">
        <header className="glass-panel pointer-events-auto flex h-14 w-full max-w-[1360px] items-center justify-between gap-3 rounded-pill pr-2 pl-5 shadow-float">
          <Logo className="shrink-0" />

          <nav aria-label="Primary" className="min-w-0">
            <ul className="flex items-center gap-0.5">
              {PRIMARY_NAV.map((item) => {
                const active = isRouteActive(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative inline-flex h-10 items-center rounded-pill px-3 text-sm font-medium transition-colors duration-[var(--dur-fast)]",
                        active
                          ? "bg-surface-2 text-text"
                          : "text-text-secondary hover:bg-surface-2/70 hover:text-text",
                      )}
                    >
                      {item.label}
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute inset-x-3 -bottom-px h-px origin-center bg-accent transition-[transform,opacity] duration-[var(--dur-base)] ease-[var(--ease-out-cubic)] motion-reduce:transition-none",
                          active ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0",
                        )}
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5">
            {availability && availabilityKind ? (
              <StatusPill
                status={availabilityKind}
                title={availability.label}
                className="hidden xl:inline-flex"
              >
                {availability.compactLabel}
              </StatusPill>
            ) : null}
            <CommandPaletteTrigger className="px-2.5" />
            <ThemeToggle />
          </div>
        </header>
      </div>

      {/* Mobile top bar */}
      <header className="glass-panel fixed inset-x-0 top-0 z-50 flex h-14 items-center justify-between gap-2 rounded-none border-x-0 border-t-0 px-4 lg:hidden">
        <Logo />
        <div className="flex items-center gap-0.5">
          {availability ? <AvailabilityDot availability={availability} /> : null}
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-haspopup="dialog"
            title="Open menu"
            className="inline-flex size-11 items-center justify-center rounded-full text-text-secondary transition-colors duration-[var(--dur-fast)] hover:bg-surface-2 hover:text-text active:bg-surface-3"
          >
            <Menu aria-hidden="true" className="size-5" strokeWidth={1.75} />
          </button>
        </div>
      </header>

      {/* Mobile bottom dock */}
      <nav
        aria-label="Primary mobile navigation"
        className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 lg:hidden"
      >
        <div className="glass-panel flex items-stretch justify-between gap-0.5 rounded-lg p-1.5 shadow-float">
          {MOBILE_DOCK_ITEMS.map((item) => {
            const active = isRouteActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-md px-1 py-1.5 transition-colors duration-[var(--dur-fast)]",
                  active ? "bg-surface-2 text-accent-text" : "text-text-secondary hover:text-text",
                )}
              >
                <NavIcon iconKey={item.icon} className="size-[1.1rem]" />
                <span className="font-mono text-[0.625rem] leading-none font-medium tracking-[0.08em] uppercase">
                  {item.label}
                </span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-haspopup="dialog"
            className="flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-md px-1 py-1.5 text-text-secondary transition-colors duration-[var(--dur-fast)] hover:text-text"
          >
            <Menu aria-hidden="true" className="size-[1.1rem]" strokeWidth={1.7} />
            <span className="font-mono text-[0.625rem] leading-none font-medium tracking-[0.08em] uppercase">
              More
            </span>
          </button>
        </div>
      </nav>

      {/* Mobile menu sheet */}
      <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
        <DialogContent
          className="dialog-sheet"
          aria-describedby={undefined}
          closeLabel="Close menu"
        >
          <DialogTitle className="font-sans text-lg font-bold tracking-[-0.01em] text-text">
            Workspace menu
          </DialogTitle>
          <DialogDescription className="sr-only">
            Navigate the workspace or search published content.
          </DialogDescription>

          <div className="mt-4">
            <CommandPaletteTrigger className="w-full justify-between rounded-sm px-3" />
          </div>

          <nav aria-label="All pages" className="mt-5">
            <ul className="flex flex-col gap-1">
              {ALL_PAGE_LINKS.map((item) => {
                const active = isRouteActive(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-12 items-center gap-3 rounded-sm border px-3 py-2 transition-colors duration-[var(--dur-fast)]",
                        active
                          ? "border-accent-line bg-accent-soft text-text"
                          : "border-transparent text-text-secondary hover:bg-surface-2 hover:text-text",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex size-8 shrink-0 items-center justify-center rounded-sm border border-border bg-surface-1",
                          active ? "text-accent-text" : "text-text-muted",
                        )}
                      >
                        <NavIcon iconKey={item.icon} className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm leading-tight font-semibold text-text">
                          {item.label}
                        </span>
                        <span className="block truncate text-xs leading-snug text-text-muted">
                          {item.description}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="mt-5 flex flex-col gap-2 border-t border-border pt-4">
            {availability && availabilityKind ? (
              <StatusPill status={availabilityKind} className="w-fit">
                {availability.label}
              </StatusPill>
            ) : null}
            {profile ? (
              <p className="text-xs leading-relaxed text-text-muted">
                {profile.fullName} · {profile.avatarUrl ? "Portrait configured" : "Monogram plate"}
              </p>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
