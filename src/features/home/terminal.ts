/**
 * Local, read-only terminal command registry.
 * Everything is precomputed on the server from real profile/settings/projects/
 * skills/social data. The browser never fetches or reveals private data.
 */
import { firstNameOf, humanizeSlug } from "@/lib/format";

export type TerminalLineTone = "default" | "data" | "muted" | "accent";

export interface TerminalOutputLine {
  text: string;
  tone?: TerminalLineTone;
}

export interface TerminalExchange {
  command: string;
  lines: TerminalOutputLine[];
}

export interface TerminalSnapshot {
  host: string;
  initial: TerminalExchange[];
  /** Keyed by base command (`stack --current` resolves to `stack`). */
  responses: Record<string, TerminalOutputLine[]>;
  chips: string[];
  commands: string[];
}

export interface TerminalProfileInput {
  fullName: string;
  headline: string | null;
  role: string | null;
  company: { name: string | null };
  shortBio: string | null;
  publicEmail: string | null;
}

export interface TerminalProjectInput {
  title: string;
  slug: string;
  isSample: boolean;
}

export interface TerminalSkillInput {
  name: string;
  categorySlug: string;
  isCore: boolean;
}

export interface TerminalCategoryInput {
  slug: string;
  name: string;
}

export interface TerminalSocialInput {
  label: string;
  url: string;
}

export interface TerminalContactInput {
  publicEmail: string | null;
  socials: readonly TerminalSocialInput[];
}

export interface TerminalDataInput {
  profile: TerminalProfileInput | null;
  projects: readonly TerminalProjectInput[];
  skills: readonly TerminalSkillInput[];
  skillCategories: readonly TerminalCategoryInput[];
  contact: TerminalContactInput;
}

export const TERMINAL_COMMANDS = [
  "help",
  "whoami",
  "about",
  "projects",
  "skills",
  "stack",
  "contact",
  "ls",
  "clear",
] as const;

export const TERMINAL_CHIPS = ["about", "projects", "skills", "contact"] as const;

const SKILL_CATEGORY_PRIORITY = ["frontend", "backend", "database", "mobile", "tools", "ai"];

/**
 * Pick up to `limit` technologies for the hero / terminal:
 * core-marked skills first, then a spread across categories in priority order.
 * Data-driven — never hardcodes technology names.
 */
export function pickTopSkills<T extends { name: string; categorySlug: string; isCore: boolean }>(
  skills: readonly T[],
  limit = 4,
): T[] {
  if (limit <= 0) return [];
  const picked: T[] = [];
  const seen = new Set<string>();

  const add = (skill: T) => {
    if (picked.length >= limit || seen.has(skill.name)) return;
    seen.add(skill.name);
    picked.push(skill);
  };

  for (const skill of skills) {
    if (skill.isCore) add(skill);
  }
  if (picked.length >= limit) return picked;

  const groups = new Map<string, T[]>();
  for (const skill of skills) {
    if (seen.has(skill.name)) continue;
    const list = groups.get(skill.categorySlug) ?? [];
    list.push(skill);
    groups.set(skill.categorySlug, list);
  }

  const priority = [
    ...SKILL_CATEGORY_PRIORITY.filter((slug) => groups.has(slug)),
    ...[...groups.keys()].filter((slug) => !SKILL_CATEGORY_PRIORITY.includes(slug)),
  ];
  const cursors = new Map(priority.map((slug) => [slug, 0]));
  let progressed = true;
  while (picked.length < limit && progressed) {
    progressed = false;
    for (const slug of priority) {
      if (picked.length >= limit) break;
      const group = groups.get(slug) ?? [];
      const cursor = cursors.get(slug) ?? 0;
      const next = group[cursor];
      if (!next) continue;
      cursors.set(slug, cursor + 1);
      add(next);
      progressed = true;
    }
  }

  return picked;
}

const muted = (text: string): TerminalOutputLine => ({ text, tone: "muted" });
const data = (text: string): TerminalOutputLine => ({ text, tone: "data" });

function buildWhoami(profile: TerminalProfileInput | null): TerminalOutputLine[] {
  if (!profile) return [muted("Profile details are not configured yet.")];
  const first = firstNameOf(profile.fullName);
  const role = profile.role?.trim();
  const company = profile.company.name?.trim();
  if (first && role) {
    return [
      data(`${first.toLowerCase()} — ${role.toLowerCase()}${company ? ` @ ${company}` : ""}`),
    ];
  }
  if (profile.headline?.trim()) return [data(profile.headline.trim())];
  if (first) return [data(first.toLowerCase())];
  return [muted("Profile details are not configured yet.")];
}

function buildAbout(profile: TerminalProfileInput | null): TerminalOutputLine[] {
  const bio = profile?.shortBio?.trim();
  if (!bio) return [muted("No short bio has been published yet.")];
  return [{ text: bio, tone: "default" }];
}

function buildProjects(projects: readonly TerminalProjectInput[]): TerminalOutputLine[] {
  if (projects.length === 0) return [muted("No published projects yet.")];
  return projects
    .slice(0, 4)
    .map((project) =>
      data(`${project.title}${project.isSample ? " [sample]" : ""} → /projects/${project.slug}`),
    );
}

function buildFeatured(projects: readonly TerminalProjectInput[]): TerminalOutputLine[] {
  const first = projects[0];
  if (!first) return [muted("No published projects yet.")];
  return [data(`${first.slug} → /projects/${first.slug}`)];
}

function buildStack(skills: readonly TerminalSkillInput[]): TerminalOutputLine[] {
  const top = pickTopSkills(skills, 5).map((skill) => skill.name);
  if (top.length === 0) return [muted("Stack details coming soon.")];
  return [data(top.join(" · "))];
}

function buildSkills(
  skills: readonly TerminalSkillInput[],
  categories: readonly TerminalCategoryInput[],
): TerminalOutputLine[] {
  if (skills.length === 0) return [muted("Stack details coming soon.")];
  const order = [
    ...categories.map((category) => category.slug),
    ...[...new Set(skills.map((skill) => skill.categorySlug))].filter(
      (slug) => !categories.some((category) => category.slug === slug),
    ),
  ];
  const names = new Map(categories.map((category) => [category.slug, category.name]));
  const lines: TerminalOutputLine[] = [];
  for (const slug of order) {
    const group = skills.filter((skill) => skill.categorySlug === slug);
    if (group.length === 0) continue;
    lines.push(
      data(
        `${(names.get(slug) ?? humanizeSlug(slug)).toLowerCase()}: ${group.map((s) => s.name).join(", ")}`,
      ),
    );
  }
  return lines;
}

function buildContact(contact: TerminalContactInput): TerminalOutputLine[] {
  const lines: TerminalOutputLine[] = [];
  if (contact.publicEmail) lines.push(data(`email: ${contact.publicEmail}`));
  for (const social of contact.socials) {
    lines.push(data(`${social.label}: ${social.url}`));
  }
  if (lines.length === 0) {
    return [muted("No public contact channels are live yet — use the collaboration form.")];
  }
  return lines;
}

function buildLs(): TerminalOutputLine[] {
  return [data("/projects  /about  /lab  /learning  /journal  /collaborate  /contact")];
}

function buildHelp(): TerminalOutputLine[] {
  return [
    muted("Available commands:"),
    data("help  whoami  about  projects  skills  stack  contact  ls  clear"),
    muted("Try: stack --current   or   open --featured"),
  ];
}

/**
 * Build the complete read-only terminal snapshot from server data.
 * `initial` is the static first session shown before any interaction.
 */
export function buildTerminalSnapshot(
  input: TerminalDataInput,
  options: { initialCommands?: readonly string[] } = {},
): TerminalSnapshot {
  const responses: Record<string, TerminalOutputLine[]> = {
    help: buildHelp(),
    whoami: buildWhoami(input.profile),
    about: buildAbout(input.profile),
    projects: buildProjects(input.projects),
    skills: buildSkills(input.skills, input.skillCategories),
    stack: buildStack(input.skills),
    contact: buildContact(input.contact),
    ls: buildLs(),
    open: buildFeatured(input.projects),
  };

  const initialCommands = options.initialCommands ?? [
    "whoami",
    "stack --current",
    "open --featured",
  ];
  const initial: TerminalExchange[] = initialCommands.map((command) => {
    const base = baseCommandOf(command);
    return {
      command,
      lines: responses[base] ?? [muted("No data available yet.")],
    };
  });

  return {
    host: "aditya@workspace",
    initial,
    responses,
    chips: [...TERMINAL_CHIPS],
    commands: [...TERMINAL_COMMANDS],
  };
}

export function baseCommandOf(raw: string): string {
  return raw.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
}

/**
 * Resolve user input locally. Returns `{ kind: "clear" }` for `clear`,
 * ignores empty input, and otherwise returns the exchange to append.
 */
export function resolveTerminalInput(
  snapshot: TerminalSnapshot,
  raw: string,
): { kind: "clear" } | { kind: "noop" } | { kind: "exchange"; exchange: TerminalExchange } {
  const trimmed = raw.replace(/\s+/g, " ").trim();
  if (!trimmed) return { kind: "noop" };
  const command = trimmed.slice(0, 120);
  const base = baseCommandOf(command);
  if (!base) return { kind: "noop" };
  if (base === "clear" || base === "cls") return { kind: "clear" };

  const lines = snapshot.responses[base];
  if (lines) return { kind: "exchange", exchange: { command, lines } };
  return {
    kind: "exchange",
    exchange: {
      command,
      lines: [muted(`command not found: ${base} — type 'help' for available commands.`)],
    },
  };
}
