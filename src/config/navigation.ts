/**
 * Site navigation map. Shared by desktop nav, mobile dock, menu sheet, footer,
 * and the command palette so routes never drift between shells.
 */

export type NavIconKey =
  "home" | "work" | "about" | "lab" | "learn" | "journal" | "collaborate" | "contact";

export interface NavItem {
  label: string;
  href: string;
  icon: NavIconKey;
  /** Short description used by the command palette and menu sheet. */
  description: string;
}

export const PRIMARY_NAV: readonly NavItem[] = [
  {
    label: "Work",
    href: "/projects",
    icon: "work",
    description: "Case studies and project write-ups",
  },
  {
    label: "About",
    href: "/about",
    icon: "about",
    description: "Story, journey, and how I work",
  },
  {
    label: "Lab",
    href: "/lab",
    icon: "lab",
    description: "Experiments, stack map, and playground",
  },
  {
    label: "Learn",
    href: "/learning",
    icon: "learn",
    description: "Roadmaps, guides, and study notes",
  },
  {
    label: "Journal",
    href: "/journal",
    icon: "journal",
    description: "Articles and lessons from building",
  },
  {
    label: "Collaborate",
    href: "/collaborate",
    icon: "collaborate",
    description: "Ways to work together",
  },
];

export const MOBILE_DOCK_ITEMS: readonly NavItem[] = [
  {
    label: "Home",
    href: "/",
    icon: "home",
    description: "The workspace home",
  },
  PRIMARY_NAV[0],
  PRIMARY_NAV[2],
  PRIMARY_NAV[3],
];

export const ALL_PAGE_LINKS: readonly NavItem[] = [
  {
    label: "Home",
    href: "/",
    icon: "home",
    description: "The workspace home",
  },
  ...PRIMARY_NAV,
  {
    label: "Contact",
    href: "/contact",
    icon: "contact",
    description: "Send a message",
  },
];

export interface FooterColumn {
  title: string;
  links: readonly { label: string; href: string }[];
}

export const FOOTER_COLUMNS: readonly FooterColumn[] = [
  {
    title: "Explore",
    links: [
      { label: "Selected work", href: "/projects" },
      { label: "About", href: "/about" },
      { label: "Developer lab", href: "/lab" },
      { label: "Journal", href: "/journal" },
    ],
  },
  {
    title: "Practice",
    links: [
      { label: "Learning hub", href: "/learning" },
      { label: "Roadmaps", href: "/learning?kind=roadmap" },
      { label: "Experiments", href: "/lab#experiments" },
      { label: "Stack", href: "/lab?tool=stack" },
    ],
  },
  {
    title: "Connect",
    links: [
      { label: "Collaborate", href: "/collaborate" },
      { label: "Contact", href: "/contact" },
    ],
  },
];

/** True when `pathname` is the route itself or one of its descendants. */
export function isRouteActive(pathname: string, href: string): boolean {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  const cleanHref = href.split(/[?#]/)[0];
  return pathname === cleanHref || pathname.startsWith(`${cleanHref}/`);
}
