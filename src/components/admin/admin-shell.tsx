"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Briefcase,
  FolderGit2,
  GraduationCap,
  Home,
  Layers,
  LayoutGrid,
  LogOut,
  Mail,
  Menu,
  MessagesSquare,
  Newspaper,
  Settings,
  Tags,
  UserRound,
  UsersRound,
  Vault,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Logo } from "@/components/ui/logo";

export interface AdminShellCounts {
  requests: number;
  messages: number;
}

export interface AdminShellProps {
  admin: { name: string; email: string; role: string };
  counts: AdminShellCounts;
  children: ReactNode;
}

const NAV_GROUPS: Array<{
  label: string;
  items: Array<{
    href: string;
    label: string;
    icon: typeof Home;
    badgeKey?: keyof AdminShellCounts;
  }>;
}> = [
  {
    label: "Workspace",
    items: [{ href: "/admin", label: "Overview", icon: LayoutGrid }],
  },
  {
    label: "Content",
    items: [
      { href: "/admin/projects", label: "Projects", icon: FolderGit2 },
      { href: "/admin/articles", label: "Articles", icon: Newspaper },
      { href: "/admin/learning", label: "Learning", icon: BookOpen },
      { href: "/admin/experiments", label: "Experiments", icon: Layers },
      { href: "/admin/activities", label: "Activities", icon: Home },
      { href: "/admin/opportunities", label: "Opportunities", icon: Briefcase },
    ],
  },
  {
    label: "People",
    items: [
      { href: "/admin/experience", label: "Experience", icon: Briefcase },
      { href: "/admin/education", label: "Education", icon: GraduationCap },
      { href: "/admin/skills", label: "Skills", icon: Layers },
      { href: "/admin/social-links", label: "Social links", icon: UsersRound },
    ],
  },
  {
    label: "Site",
    items: [
      { href: "/admin/profile", label: "Profile", icon: UserRound },
      { href: "/admin/settings", label: "Settings", icon: Settings },
      { href: "/admin/taxonomy", label: "Taxonomy", icon: Tags },
      { href: "/admin/media", label: "Media library", icon: Vault },
    ],
  },
  {
    label: "Inbox",
    items: [
      {
        href: "/admin/requests",
        label: "Collaboration requests",
        icon: MessagesSquare,
        badgeKey: "requests",
      },
      { href: "/admin/messages", label: "Contact messages", icon: Mail, badgeKey: "messages" },
    ],
  },
  {
    label: "Account",
    items: [{ href: "/admin/account", label: "Account & security", icon: UserRound }],
  },
];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function NavContent({ counts, onNavigate }: { counts: AdminShellCounts; onNavigate?: () => void }) {
  const pathname = usePathname() ?? "/admin";
  return (
    <nav aria-label="Admin" className="flex flex-col gap-5">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          <h2 className="px-2 font-mono text-[0.625rem] leading-none font-medium tracking-[0.14em] text-text-faint uppercase">
            {group.label}
          </h2>
          <ul className="mt-2 space-y-0.5">
            {group.items.map((item) => {
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              const badge = item.badgeKey ? counts[item.badgeKey] : 0;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={onNavigate}
                    className={cn(
                      "flex min-h-10 items-center gap-2.5 rounded-sm px-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-accent-soft text-accent-text"
                        : "text-text-secondary hover:bg-surface-2 hover:text-text",
                    )}
                  >
                    <item.icon aria-hidden="true" className="size-4 shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {badge > 0 ? (
                      <Badge variant="accent" className="h-5 px-1.5">
                        {badge}
                      </Badge>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** Dashboard chrome: sidebar (desktop) / drawer (mobile), topbar, account footer. */
export function AdminShell({ admin, counts, children }: AdminShellProps) {
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    try {
      await fetch("/api/admin/auth/logout", { method: "POST" });
    } catch {
      // Cookie clearing happens server-side on success; continue regardless.
    }
    router.push("/admin/login");
    router.refresh();
  }

  const accountBlock = (
    <div className="border-t border-border p-3">
      <div className="flex items-center gap-3 px-1">
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-full border border-accent-line bg-accent-soft font-mono text-[0.6875rem] font-semibold text-accent-text"
        >
          {initials(admin.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm leading-snug font-medium text-text">{admin.name}</p>
          <p className="truncate text-xs leading-snug text-text-muted">{admin.email}</p>
        </div>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="md"
        className="mt-2 w-full justify-start"
        disabled={signingOut}
        onClick={signOut}
      >
        <LogOut aria-hidden="true" className="size-4" />
        {signingOut ? "Signing out…" : "Sign out"}
      </Button>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-bg">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-surface-1 lg:flex">
        <div className="flex h-16 items-center border-b border-border px-4">
          <Logo href="/admin" />
          <Badge variant="outline" className="ml-auto">
            Admin
          </Badge>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <NavContent counts={counts} />
        </div>
        {accountBlock}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-border bg-bg/90 px-4 backdrop-blur-sm md:px-6">
          <Dialog open={drawerOpen} onOpenChange={setDrawerOpen}>
            <Button
              type="button"
              variant="secondary"
              size="icon"
              className="lg:hidden"
              aria-label="Open admin navigation"
              onClick={() => setDrawerOpen(true)}
            >
              <Menu aria-hidden="true" className="size-5" />
            </Button>
            <DialogContent
              showCloseButton={false}
              className="[animation:none] p-0"
              style={{
                top: 0,
                left: 0,
                height: "100dvh",
                maxHeight: "none",
                width: "min(20rem, 88vw)",
                transform: "none",
                borderRadius: 0,
              }}
            >
              <div className="flex h-full flex-col">
                <div className="flex h-16 items-center justify-between border-b border-border px-4">
                  <DialogTitle className="sr-only">Admin navigation</DialogTitle>
                  <DialogDescription className="sr-only">
                    Choose a section of the admin dashboard.
                  </DialogDescription>
                  <Logo href="/admin" />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Close admin navigation"
                    onClick={() => setDrawerOpen(false)}
                  >
                    <X aria-hidden="true" className="size-5" />
                  </Button>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto p-3">
                  <NavContent counts={counts} onNavigate={() => setDrawerOpen(false)} />
                </div>
                {accountBlock}
              </div>
            </DialogContent>
          </Dialog>

          <Logo href="/admin" className="lg:hidden" />
          <p className="hidden font-mono text-[0.6875rem] tracking-[0.12em] text-text-muted uppercase lg:block">
            Dashboard
          </p>
          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/"
              className="hidden min-h-11 items-center rounded-sm px-3 font-mono text-[0.6875rem] font-medium tracking-[0.08em] text-text-secondary uppercase transition-colors hover:text-text sm:inline-flex"
            >
              View site
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 px-4 py-6 md:px-6 md:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
