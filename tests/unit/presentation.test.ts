import { describe, expect, it } from "vitest";
import {
  AVAILABILITY_COMPACT_LABELS,
  AVAILABILITY_LABELS,
  resolveAvailability,
} from "@/features/settings/availability";
import { externalLinkAttributes, isInternalPath, isSafePublicUrl } from "@/lib/url";
import {
  firstNameOf,
  formatDateRange,
  formatLogDay,
  formatLongDate,
  formatMonthYear,
  formatYear,
  humanizeSlug,
  initialsOf,
} from "@/lib/format";
import { SEARCH_MAX_QUERY_LENGTH, searchQuerySchema } from "@/features/search/search.schema";
import {
  buildTerminalSnapshot,
  pickTopSkills,
  resolveTerminalInput,
  TERMINAL_COMMANDS,
  TERMINAL_CHIPS,
} from "@/features/home/terminal";

const settingsWithAvailability = (availability: Record<string, unknown> | undefined) =>
  ({ availability }) as unknown as Parameters<typeof resolveAvailability>[0];

describe("availability presentation", () => {
  it("returns null when availability is not configured", () => {
    expect(resolveAvailability(null)).toBeNull();
    expect(resolveAvailability(settingsWithAvailability(undefined))).toBeNull();
  });

  it("maps open, limited, and closed statuses to documented labels", () => {
    expect(
      resolveAvailability(
        settingsWithAvailability({ status: "open", acceptingCollaborations: true }),
      ),
    ).toMatchObject({
      status: "open",
      label: AVAILABILITY_LABELS.open,
      compactLabel: AVAILABILITY_COMPACT_LABELS.open,
      acceptingCollaborations: true,
    });
    expect(
      resolveAvailability(
        settingsWithAvailability({ status: "limited", acceptingCollaborations: true }),
      ),
    ).toMatchObject({ status: "limited", acceptingCollaborations: false });
    expect(
      resolveAvailability(
        settingsWithAvailability({ status: "closed", acceptingCollaborations: false }),
      ),
    ).toMatchObject({ status: "closed", label: AVAILABILITY_LABELS.closed });
  });

  it("downgrades open + not accepting to limited", () => {
    expect(
      resolveAvailability(
        settingsWithAvailability({ status: "open", acceptingCollaborations: false }),
      ),
    ).toMatchObject({
      status: "limited",
      label: AVAILABILITY_LABELS.limited,
      acceptingCollaborations: false,
    });
  });
});

describe("public URL helpers", () => {
  it("accepts https, http, and same-site paths only", () => {
    expect(isSafePublicUrl("https://example.com/a?b=1")).toBe(true);
    expect(isSafePublicUrl("http://localhost:3000/x")).toBe(true);
    expect(isSafePublicUrl("/projects/ecomax")).toBe(true);
    expect(isSafePublicUrl("mailto:hello@example.com")).toBe(false);
    expect(isSafePublicUrl("javascript:alert(1)")).toBe(false);
    expect(isSafePublicUrl("data:text/html,<script>")).toBe(false);
    expect(isSafePublicUrl("//evil.example")).toBe(false);
    expect(isSafePublicUrl("https://")).toBe(false);
    expect(isSafePublicUrl("")).toBe(false);
    expect(isSafePublicUrl(null)).toBe(false);
  });

  it("treats internal paths as same-tab links and external URLs as safe new tabs", () => {
    expect(isInternalPath("/projects")).toBe(true);
    expect(isInternalPath("//evil.example")).toBe(false);
    expect(externalLinkAttributes("/projects")).toEqual({});
    expect(externalLinkAttributes("https://example.com")).toEqual({
      target: "_blank",
      rel: "noopener noreferrer",
    });
  });
});

describe("date and identity formatting", () => {
  it("formats UTC dates deterministically and tolerates missing values", () => {
    expect(formatMonthYear("2025-12-01T00:00:00.000Z")).toBe("Dec 2025");
    expect(formatLogDay("2026-12-18T23:30:00.000Z")).toBe("18 DEC");
    expect(formatLongDate("2025-01-05T00:00:00.000Z")).toBe("5 January 2025");
    expect(formatYear("2025-01-05T00:00:00.000Z")).toBe("2025");
    expect(formatMonthYear(null)).toBeNull();
    expect(formatLongDate("not-a-date")).toBeNull();
    expect(formatLogDay(undefined)).toBe("—");
  });

  it("never invents dates in ranges", () => {
    expect(formatDateRange("2024-01-01T00:00:00.000Z", "2025-01-01T00:00:00.000Z")).toBe(
      "Jan 2024 — Jan 2025",
    );
    expect(formatDateRange("2024-01-01T00:00:00.000Z", null, true)).toBe("Jan 2024 — Present");
    expect(formatDateRange("2024-01-01T00:00:00.000Z", null, false)).toBe("Jan 2024");
    expect(formatDateRange(null, null, true)).toBe("Current");
    expect(formatDateRange(null, null, false)).toBeNull();
  });

  it("derives initials, first names, and slug fallbacks", () => {
    expect(firstNameOf("Aditya Bapusaheb Chaudhari")).toBe("Aditya");
    expect(firstNameOf("  ")).toBeNull();
    expect(initialsOf("Aditya Bapusaheb Chaudhari")).toBe("AC");
    expect(initialsOf("Aditya")).toBe("AD");
    expect(initialsOf("")).toBe("A");
    expect(humanizeSlug("ecomax-ecare-crm")).toBe("Ecomax Ecare Crm");
  });
});

describe("search query schema", () => {
  it("trims, requires 1–80 characters, and rejects oversized or empty input", () => {
    expect(searchQuerySchema.parse({ q: "  ecomax  " })).toEqual({ q: "ecomax" });
    expect(searchQuerySchema.safeParse({ q: "" }).success).toBe(false);
    expect(searchQuerySchema.safeParse({ q: "   " }).success).toBe(false);
    expect(searchQuerySchema.safeParse({ q: "x".repeat(SEARCH_MAX_QUERY_LENGTH) }).success).toBe(
      true,
    );
    expect(
      searchQuerySchema.safeParse({ q: "x".repeat(SEARCH_MAX_QUERY_LENGTH + 1) }).success,
    ).toBe(false);
  });
});

describe("terminal engine", () => {
  const snapshot = buildTerminalSnapshot({
    profile: {
      fullName: "Aditya Bapusaheb Chaudhari",
      headline: "Full-Stack Software Developer",
      role: "Junior Software Developer",
      company: { name: "Akarvi Labs Pvt. Ltd." },
      shortBio: "Builds practical web experiences.",
      publicEmail: null,
    },
    projects: [
      { title: "Ecomax E-Care CRM", slug: "ecomax-ecare-crm", isSample: true },
      { title: "LimeGrid", slug: "limegrid-ui", isSample: false },
    ],
    skills: [
      { name: "TypeScript", categorySlug: "frontend", isCore: false },
      { name: "Node.js", categorySlug: "backend", isCore: false },
      { name: "Java", categorySlug: "backend", isCore: true },
      { name: "MongoDB", categorySlug: "database", isCore: true },
    ],
    skillCategories: [
      { slug: "frontend", name: "Frontend" },
      { slug: "backend", name: "Backend" },
      { slug: "database", name: "Database" },
    ],
    contact: {
      publicEmail: null,
      socials: [{ label: "GitHub", url: "https://github.com/example" }],
    },
  });

  it("precomputes the initial session and responses", () => {
    expect(snapshot.host).toBe("aditya@workspace");
    expect(snapshot.initial.map((exchange) => exchange.command)).toEqual([
      "whoami",
      "stack --current",
      "open --featured",
    ]);
    expect(snapshot.initial[0].lines[0]?.text).toBe(
      "aditya — junior software developer @ Akarvi Labs Pvt. Ltd.",
    );
    expect(snapshot.responses.projects?.map((line) => line.text)).toEqual([
      "Ecomax E-Care CRM [sample] → /projects/ecomax-ecare-crm",
      "LimeGrid → /projects/limegrid-ui",
    ]);
    expect(snapshot.responses.contact?.map((line) => line.text)).toEqual([
      "GitHub: https://github.com/example",
    ]);
    expect(snapshot.chips).toEqual([...TERMINAL_CHIPS]);
    expect(snapshot.commands).toEqual([...TERMINAL_COMMANDS]);
  });

  it("prioritizes core skills then spreads across categories", () => {
    const picked = pickTopSkills(
      [
        { name: "TypeScript", categorySlug: "frontend", isCore: false },
        { name: "Node.js", categorySlug: "backend", isCore: false },
        { name: "Java", categorySlug: "backend", isCore: true },
        { name: "MongoDB", categorySlug: "database", isCore: true },
      ],
      4,
    );
    expect(picked.map((skill) => skill.name)).toEqual(["Java", "MongoDB", "TypeScript", "Node.js"]);
    expect(pickTopSkills([], 4)).toEqual([]);
  });

  it("resolves clear, noop, unknown, base commands, and whitespace", () => {
    expect(resolveTerminalInput(snapshot, "   ")).toEqual({ kind: "noop" });
    expect(resolveTerminalInput(snapshot, "clear")).toEqual({ kind: "clear" });
    expect(resolveTerminalInput(snapshot, "CLS now")).toEqual({ kind: "clear" });
    expect(resolveTerminalInput(snapshot, "  STACK   --current ")).toMatchObject({
      kind: "exchange",
      exchange: { command: "STACK --current" },
    });
    const unknown = resolveTerminalInput(snapshot, "deploy");
    expect(unknown).toMatchObject({ kind: "exchange" });
    if (unknown.kind === "exchange") {
      expect(unknown.exchange.lines[0]?.text).toContain("command not found: deploy");
    }
  });

  it("handles missing profile/contact data honestly", () => {
    const empty = buildTerminalSnapshot({
      profile: null,
      projects: [],
      skills: [],
      skillCategories: [],
      contact: { publicEmail: null, socials: [] },
    });
    expect(empty.responses.whoami?.[0]?.text).toBe("Profile details are not configured yet.");
    expect(empty.responses.projects?.[0]?.text).toBe("No published projects yet.");
    expect(empty.responses.skills?.[0]?.text).toBe("Stack details coming soon.");
    expect(empty.responses.contact?.[0]?.text).toContain("No public contact channels");
  });
});
