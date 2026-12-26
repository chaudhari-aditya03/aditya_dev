import type { ProjectFilters } from "./project.schema";
import type { ProjectSort } from "./project.schema";

/** Pure URL-state helpers for the project explorer (safe on server and client). */

export type ProjectView = "grid" | "list";

export interface ProjectExplorerState {
  q: string;
  category: string;
  tech: string;
  stage: string;
  sort: ProjectSort;
  page: number;
  view: ProjectView;
}

export const DEFAULT_PROJECT_PAGE_SIZE = 12;
export const PROJECT_VIEW_STORAGE_KEY = "adityadev-projects-view";

export function normalizeProjectView(value: unknown): ProjectView {
  return value === "list" ? "list" : "grid";
}

export function toExplorerState(filters: ProjectFilters, view: ProjectView): ProjectExplorerState {
  return {
    q: filters.q,
    category: filters.category,
    tech: filters.tech,
    stage: filters.stage,
    sort: filters.sort,
    page: filters.page,
    view,
  };
}

export function hasActiveProjectFilters(
  state: Pick<ProjectExplorerState, "q" | "category" | "tech" | "stage">,
): boolean {
  return (
    Boolean(state.q) || state.category !== "all" || state.tech !== "all" || state.stage !== "all"
  );
}

/** Count active filter controls excluding the free-text search. */
export function countActiveProjectFilters(
  state: Pick<ProjectExplorerState, "category" | "tech" | "stage">,
): number {
  return (
    (state.category !== "all" ? 1 : 0) +
    (state.tech !== "all" ? 1 : 0) +
    (state.stage !== "all" ? 1 : 0)
  );
}

/**
 * Unknown categories or technologies fall back to `all` instead of producing a
 * silently empty result; technologies are matched case-insensitively against
 * the published option list and normalized to the stored value.
 */
export function normalizeExplorerFilters(
  filters: ProjectFilters,
  options: { categories: readonly string[]; tech: readonly string[] },
): ProjectFilters {
  const category =
    filters.category !== "all" && options.categories.includes(filters.category)
      ? filters.category
      : "all";
  const requestedTech = filters.tech.trim().toLowerCase();
  const matchedTech =
    requestedTech === "all"
      ? "all"
      : (options.tech.find((tech) => tech.toLowerCase() === requestedTech) ?? "all");

  return { ...filters, category, tech: matchedTech };
}

export type PaginationItem = number | "ellipsis";

/** Compact pagination items (`1 … 4 5 6 … 12`) for large result sets. */
export function getPaginationItems(page: number, totalPages: number): PaginationItem[] {
  const safeTotal = Math.max(1, Math.trunc(totalPages));
  const safePage = Math.min(Math.max(1, Math.trunc(page)), safeTotal);

  if (safeTotal <= 7) {
    return Array.from({ length: safeTotal }, (_, index) => index + 1);
  }

  const candidates = [...new Set([1, safePage - 1, safePage, safePage + 1, safeTotal])]
    .filter((value) => value >= 1 && value <= safeTotal)
    .sort((a, b) => a - b);

  const items: PaginationItem[] = [];
  let previous = 0;

  for (const value of candidates) {
    if (previous === 0) {
      items.push(value);
    } else {
      if (value - previous === 2) items.push(previous + 1);
      else if (value - previous > 2) items.push("ellipsis");
      items.push(value);
    }
    previous = value;
  }

  return items;
}

export interface BuildProjectUrlOptions {
  /** Include `view=list` in the query when the list view is selected. */
  includeView?: boolean;
}

/** Build a shareable `/projects` URL from state, omitting defaults. */
export function buildProjectHref(
  state: ProjectExplorerState,
  overrides: Partial<ProjectExplorerState> = {},
  options: BuildProjectUrlOptions = {},
): string {
  const next = { ...state, ...overrides };
  const params = new URLSearchParams();

  if (next.q) params.set("q", next.q);
  if (next.category && next.category !== "all") params.set("category", next.category);
  if (next.tech && next.tech !== "all") params.set("tech", next.tech);
  if (next.stage && next.stage !== "all") params.set("stage", next.stage);
  if (next.sort && next.sort !== "featured") params.set("sort", next.sort);
  if (next.page > 1) params.set("page", String(next.page));
  if (options.includeView && next.view === "list") params.set("view", "list");

  const query = params.toString();
  return query ? `/projects?${query}` : "/projects";
}

/** Filter changes always reset to page 1. */
export function withFilterChange(
  state: ProjectExplorerState,
  overrides: Partial<ProjectExplorerState>,
): ProjectExplorerState {
  return { ...state, page: 1, ...overrides };
}

export const PROJECT_SORT_LABELS: Record<ProjectSort, string> = {
  featured: "Featured first",
  newest: "Newest",
  az: "A–Z",
  updated: "Recently updated",
};

export const PROJECT_STAGE_OPTIONS = [
  { value: "all", label: "All stages" },
  { value: "concept", label: "Concept" },
  { value: "in-progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "maintained", label: "Maintained" },
  { value: "paused", label: "Paused" },
] as const;
