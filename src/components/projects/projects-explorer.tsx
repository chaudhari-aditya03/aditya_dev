"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { categoryLabel, PROJECT_STAGE_LABELS } from "@/config/labels";
import type { ProjectFilters, ProjectSort } from "@/features/projects/project.schema";
import type { ProjectStage, ProjectSummaryDTO } from "@/features/projects/project.types";
import {
  buildProjectHref,
  countActiveProjectFilters,
  getPaginationItems,
  hasActiveProjectFilters,
  PROJECT_SORT_LABELS,
  PROJECT_STAGE_OPTIONS,
  PROJECT_VIEW_STORAGE_KEY,
  type ProjectExplorerState,
  type ProjectView,
} from "@/features/projects/project-url";
import { ProjectCard } from "@/components/shared/project-card";
import { ProjectListCard } from "@/components/projects/project-list-card";
import { Badge, TechTag } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export interface ExplorerCategory {
  slug: string;
  name: string;
}

export type ExplorerProject = ProjectSummaryDTO & { categoryName: string };

export interface ProjectsExplorerProps {
  filters: ProjectFilters;
  projects: ExplorerProject[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  categories: ExplorerCategory[];
  techOptions: string[];
  /** True when the URL explicitly contained a valid `view` param. */
  explicitView: boolean;
}

interface SheetDraft {
  category: string;
  tech: string;
  stage: string;
  sort: ProjectSort;
}

const SORT_OPTIONS: Array<{ value: ProjectSort; label: string }> = [
  { value: "featured", label: PROJECT_SORT_LABELS.featured },
  { value: "newest", label: PROJECT_SORT_LABELS.newest },
  { value: "az", label: PROJECT_SORT_LABELS.az },
  { value: "updated", label: PROJECT_SORT_LABELS.updated },
];

const VIEW_OPTIONS: Array<{ value: ProjectView; label: string; icon: typeof LayoutGrid }> = [
  { value: "grid", label: "Grid view", icon: LayoutGrid },
  { value: "list", label: "List view", icon: List },
];

function defaultsFromFilters(filters: ProjectFilters): SheetDraft {
  return {
    category: filters.category,
    tech: filters.tech,
    stage: filters.stage,
    sort: filters.sort,
  };
}

/**
 * Project Explorer client layer. Filtering, sorting, and pagination are all
 * server-rendered from the URL; this component owns the GET form fallback,
 * debounced search, category chips, mobile filter sheet, view toggle, and
 * pending/empty result surfaces.
 */
export function ProjectsExplorer({
  filters,
  projects,
  total,
  page,
  pageSize,
  totalPages,
  categories,
  techOptions,
  explicitView,
}: ProjectsExplorerProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState(filters.q);
  const requestedQuery = useRef<string | null>(null);
  const searchId = useId();
  const categoryId = useId();
  const techId = useId();
  const stageId = useId();
  const sortId = useId();
  const sheetCategoryId = useId();
  const sheetTechId = useId();
  const sheetStageId = useId();
  const sheetSortId = useId();

  const navigate = useCallback(
    (
      overrides: Partial<ProjectExplorerState>,
      options: { replace?: boolean; immediate?: boolean } = {},
    ) => {
      const href = buildProjectHref(filters, overrides, { includeView: true });
      const run = () => {
        if (options.replace) router.replace(href, { scroll: false });
        else router.push(href, { scroll: false });
      };
      // Sheet apply/clear close the dialog in the same tick; a transition
      // started by the unmounting sheet content can be cancelled, so those
      // navigations run immediately instead.
      if (options.immediate) run();
      else startTransition(run);
    },
    [filters, router],
  );

  // Keep the local input aligned with URL-driven resets (chips, clear, back/forward).
  useEffect(() => {
    if (requestedQuery.current === filters.q) {
      requestedQuery.current = null;
      return;
    }
    setQuery(filters.q);
  }, [filters.q]);

  // Debounced search: 300 ms after typing stops, update the URL (2+ chars, or empty).
  useEffect(() => {
    const normalized = query.replace(/\s+/g, " ").trim().slice(0, 100);
    if (normalized.length === 1) return;
    if (normalized === filters.q) return;

    const timer = window.setTimeout(() => {
      requestedQuery.current = normalized;
      navigate({ q: normalized, page: 1 }, { replace: true });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [filters.q, navigate, query]);

  // Persist view in localStorage; restore a saved list view when the URL has no explicit view.
  useEffect(() => {
    try {
      if (explicitView) {
        window.localStorage.setItem(PROJECT_VIEW_STORAGE_KEY, filters.view);
        return;
      }
      const stored = window.localStorage.getItem(PROJECT_VIEW_STORAGE_KEY);
      if (stored === "list" && filters.view !== "list") {
        navigate({ view: "list" }, { replace: true });
      }
    } catch {
      // Storage can be unavailable (private mode / blocked); URL state still works.
    }
  }, [explicitView, filters.view, navigate]);

  const categoryChips = useMemo(() => [{ slug: "all", name: "All" }, ...categories], [categories]);

  const activeFilters = hasActiveProjectFilters(filters);
  const activeControlCount = countActiveProjectFilters(filters);

  const activeChips: Array<{
    key: string;
    label: string;
    clear: Partial<ProjectExplorerState>;
  }> = [];
  if (filters.q) {
    activeChips.push({
      key: "q",
      label: `Search: “${filters.q}”`,
      clear: { q: "", page: 1 },
    });
  }
  if (filters.category !== "all") {
    activeChips.push({
      key: "category",
      label: `Category: ${categoryLabel(categories, filters.category)}`,
      clear: { category: "all", page: 1 },
    });
  }
  if (filters.tech !== "all") {
    activeChips.push({
      key: "tech",
      label: `Tech: ${filters.tech}`,
      clear: { tech: "all", page: 1 },
    });
  }
  if (filters.stage !== "all") {
    activeChips.push({
      key: "stage",
      label: `Stage: ${PROJECT_STAGE_LABELS[filters.stage as ProjectStage] ?? filters.stage}`,
      clear: { stage: "all", page: 1 },
    });
  }

  const clearAllHref = buildProjectHref(
    filters,
    { q: "", category: "all", tech: "all", stage: "all", page: 1 },
    { includeView: true },
  );

  function applySelect(name: "category" | "tech" | "stage" | "sort", value: string) {
    const overrides: Partial<ProjectExplorerState> = { page: 1 };
    if (name === "category") overrides.category = value;
    else if (name === "tech") overrides.tech = value;
    else if (name === "stage") overrides.stage = value;
    else overrides.sort = value as ProjectSort;
    navigate(overrides);
  }

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = query.replace(/\s+/g, " ").trim().slice(0, 100);
    const submitted = normalized.length >= 2 ? normalized : "";
    requestedQuery.current = submitted;
    setQuery(submitted);
    navigate({ q: submitted, page: 1 });
  }

  function setView(view: ProjectView) {
    if (view === filters.view) return;
    try {
      window.localStorage.setItem(PROJECT_VIEW_STORAGE_KEY, view);
    } catch {
      // Ignore storage failures.
    }
    navigate({ view }, { replace: true });
  }

  function pageHref(target: number): string {
    return buildProjectHref(filters, { page: target }, { includeView: true });
  }

  const startIndex = total === 0 ? 0 : (page - 1) * pageSize;
  const endIndex = total === 0 ? 0 : Math.min(startIndex + projects.length, total);
  const paginationItems = getPaginationItems(page, totalPages);

  return (
    <div className="container-page">
      {/* Filter bar */}
      <div className="border-y border-border py-5">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filter projects by category"
              className="-mx-[clamp(20px,4vw,64px)] flex [scrollbar-width:none] items-center gap-2 overflow-x-auto px-[clamp(20px,4vw,64px)] pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
            >
              {categoryChips.map((category) => {
                const active = filters.category === category.slug;
                return (
                  <Link
                    key={category.slug}
                    href={buildProjectHref(
                      filters,
                      { category: category.slug, page: 1 },
                      { includeView: true },
                    )}
                    aria-current={active ? "true" : undefined}
                    scroll={false}
                    className={cn(
                      "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-pill border px-4 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.08em] uppercase transition-colors duration-[var(--dur-fast)]",
                      active
                        ? "border-accent-line bg-accent-soft text-accent-text"
                        : "border-border bg-surface-1 text-text-secondary hover:border-border-strong hover:text-text",
                    )}
                  >
                    {active ? <Check aria-hidden="true" className="size-3.5" /> : null}
                    {category.name}
                  </Link>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="Project layout"
              className="inline-flex shrink-0 rounded-sm border border-border-strong bg-surface-1 p-0.5"
            >
              {VIEW_OPTIONS.map(({ value, label, icon: Icon }) => {
                const active = filters.view === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-label={label}
                    aria-pressed={active}
                    onClick={() => setView(value)}
                    className={cn(
                      "inline-flex h-10 items-center gap-1.5 rounded-xs px-3 font-mono text-[0.625rem] leading-none font-medium tracking-[0.08em] uppercase transition-colors duration-[var(--dur-fast)]",
                      active
                        ? "bg-accent-soft text-accent-text"
                        : "text-text-muted hover:text-text",
                    )}
                  >
                    <Icon aria-hidden="true" className="size-4" />
                    <span className="hidden sm:inline">{value}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <form
              method="get"
              action="/projects"
              onSubmit={handleSearchSubmit}
              role="search"
              aria-label="Search and filter projects"
              className="flex min-w-0 flex-1 flex-col gap-3 md:flex-row md:items-center"
            >
              {filters.view === "list" ? <input type="hidden" name="view" value="list" /> : null}
              <div className="relative min-w-0 flex-1">
                <label htmlFor={searchId} className="sr-only">
                  Search projects
                </label>
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-text-muted"
                />
                <Input
                  id={searchId}
                  name="q"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search projects, stacks, or tags…"
                  maxLength={100}
                  autoComplete="off"
                  className="pl-10"
                />
              </div>

              <div className="hidden min-w-0 items-center gap-2 md:flex">
                <label htmlFor={categoryId} className="sr-only">
                  Category
                </label>
                <Select
                  id={categoryId}
                  name="category"
                  value={filters.category}
                  onChange={(event) => applySelect("category", event.target.value)}
                  wrapperClassName="w-[9.5rem]"
                >
                  {categoryChips.map((category) => (
                    <option key={category.slug} value={category.slug}>
                      {category.name}
                    </option>
                  ))}
                </Select>

                <label htmlFor={techId} className="sr-only">
                  Technology
                </label>
                <Select
                  id={techId}
                  name="tech"
                  value={filters.tech}
                  onChange={(event) => applySelect("tech", event.target.value)}
                  wrapperClassName="w-[9.5rem]"
                >
                  <option value="all">All technologies</option>
                  {techOptions.map((tech) => (
                    <option key={tech} value={tech}>
                      {tech}
                    </option>
                  ))}
                </Select>

                <label htmlFor={stageId} className="sr-only">
                  Stage
                </label>
                <Select
                  id={stageId}
                  name="stage"
                  value={filters.stage}
                  onChange={(event) => applySelect("stage", event.target.value)}
                  wrapperClassName="w-[9rem]"
                >
                  {PROJECT_STAGE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>

                <label htmlFor={sortId} className="sr-only">
                  Sort projects
                </label>
                <Select
                  id={sortId}
                  name="sort"
                  value={filters.sort}
                  onChange={(event) => applySelect("sort", event.target.value)}
                  wrapperClassName="w-[10.5rem]"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <Button type="submit" variant="secondary" size="md" className="flex-1 md:flex-none">
                  <Search aria-hidden="true" className="size-4" />
                  Search
                </Button>
                <MobileFilterSheet
                  filters={filters}
                  categories={categoryChips}
                  techOptions={techOptions}
                  activeCount={activeControlCount}
                  ids={{
                    category: sheetCategoryId,
                    tech: sheetTechId,
                    stage: sheetStageId,
                    sort: sheetSortId,
                  }}
                  onApply={(draft) => {
                    navigate({ ...draft, page: 1 }, { immediate: true });
                  }}
                  onClearAll={() => {
                    navigate(
                      {
                        q: "",
                        category: "all",
                        tech: "all",
                        stage: "all",
                        sort: "featured",
                        page: 1,
                      },
                      { immediate: true },
                    );
                  }}
                />
              </div>
            </form>
          </div>

          {/* Active chips + result summary */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-wrap items-center gap-2" aria-label="Active filters">
              {activeChips.length > 0 ? (
                <>
                  {activeChips.map((chip) => (
                    <Link
                      key={chip.key}
                      href={buildProjectHref(filters, chip.clear, { includeView: true })}
                      scroll={false}
                      aria-label={`Remove filter ${chip.label}`}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-pill border border-accent-line bg-accent-soft px-3 font-mono text-[0.625rem] leading-none font-medium tracking-[0.06em] text-accent-text uppercase transition-colors hover:border-accent"
                    >
                      {chip.label}
                      <X aria-hidden="true" className="size-3" />
                    </Link>
                  ))}
                  <Link
                    href={clearAllHref}
                    scroll={false}
                    className="inline-flex min-h-9 items-center rounded-xs px-2 font-mono text-[0.625rem] leading-none font-medium tracking-[0.08em] text-text-muted uppercase underline decoration-border-strong underline-offset-4 transition-colors hover:text-text"
                  >
                    Clear all
                  </Link>
                </>
              ) : (
                <span className="font-mono text-[0.625rem] leading-none tracking-[0.08em] text-text-muted uppercase">
                  No filters applied
                </span>
              )}
            </div>

            <p
              aria-live="polite"
              className="shrink-0 font-mono text-[0.6875rem] leading-none tracking-[0.06em] text-text-muted uppercase"
            >
              {total === 0
                ? "0 case studies"
                : `Showing ${startIndex + 1}–${endIndex} of ${total} ${
                    total === 1 ? "case study" : "case studies"
                  }`}
              {pending ? <span className="ml-2 text-accent-text">Updating…</span> : null}
            </p>
          </div>
        </div>
      </div>

      {/* Results */}
      <div
        aria-busy={pending || undefined}
        className={cn(
          "mt-8 transition-opacity duration-[var(--dur-fast)]",
          pending && "opacity-55",
        )}
      >
        {projects.length > 0 ? (
          filters.view === "list" ? (
            <div className="flex flex-col gap-4">
              {projects.map((project, index) => (
                <ProjectListCard
                  key={project.id}
                  project={project}
                  categoryName={project.categoryName}
                  index={startIndex + index + 1}
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-12 md:gap-6">
              {projects.map((project, index) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  categoryName={project.categoryName}
                  index={startIndex + index + 1}
                  variant="compact"
                  className="md:col-span-6 xl:col-span-4"
                  sizes="(min-width: 1280px) 30vw, (min-width: 768px) 46vw, 100vw"
                />
              ))}
            </div>
          )
        ) : (
          <EmptyState
            icon={Search}
            title={
              activeFilters
                ? "No case studies match these filters"
                : "No published case studies yet"
            }
            description={
              activeFilters
                ? "Try a broader search, a different technology, or clear the active filters to see every case study."
                : "The first build log is in progress. Published case studies will appear here once they are ready."
            }
            action={
              activeFilters ? (
                <Link
                  href={clearAllHref}
                  scroll={false}
                  className={buttonStyles({ variant: "secondary", size: "md" })}
                >
                  Clear filters
                </Link>
              ) : (
                <Link href="/" className={buttonStyles({ variant: "secondary", size: "md" })}>
                  Back to the desk
                </Link>
              )
            }
            className="py-16"
          />
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 ? (
        <nav
          aria-label="Project pages"
          className="mt-10 flex flex-col gap-4 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="font-mono text-[0.6875rem] leading-none tracking-[0.06em] text-text-muted uppercase">
            Page {page} of {totalPages}
          </p>
          <ul className="flex flex-wrap items-center gap-2">
            <li>
              {page > 1 ? (
                <Link
                  href={pageHref(page - 1)}
                  scroll={false}
                  aria-label="Previous page"
                  className={buttonStyles({ variant: "secondary", size: "sm" })}
                >
                  <ArrowLeft aria-hidden="true" className="size-3.5" />
                  Previous
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className={buttonStyles({
                    variant: "secondary",
                    size: "sm",
                    className: "pointer-events-none opacity-40",
                  })}
                >
                  <ArrowLeft aria-hidden="true" className="size-3.5" />
                  Previous
                </span>
              )}
            </li>
            {paginationItems.map((item, index) =>
              item === "ellipsis" ? (
                <li
                  key={`ellipsis-${index}`}
                  aria-hidden="true"
                  className="px-1 font-mono text-xs text-text-muted"
                >
                  …
                </li>
              ) : (
                <li key={item}>
                  <Link
                    href={pageHref(item)}
                    scroll={false}
                    aria-label={`Page ${item}`}
                    aria-current={item === page ? "page" : undefined}
                    className={cn(
                      "inline-flex size-9 items-center justify-center rounded-sm border font-mono text-xs leading-none transition-colors",
                      item === page
                        ? "border-accent-line bg-accent-soft font-semibold text-accent-text"
                        : "border-border-strong text-text-secondary hover:border-text-muted hover:text-text",
                    )}
                  >
                    {item}
                  </Link>
                </li>
              ),
            )}
            <li>
              {page < totalPages ? (
                <Link
                  href={pageHref(page + 1)}
                  scroll={false}
                  aria-label="Next page"
                  className={buttonStyles({ variant: "secondary", size: "sm" })}
                >
                  Next
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className={buttonStyles({
                    variant: "secondary",
                    size: "sm",
                    className: "pointer-events-none opacity-40",
                  })}
                >
                  Next
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </span>
              )}
            </li>
          </ul>
        </nav>
      ) : null}
    </div>
  );
}

interface MobileFilterSheetProps {
  filters: ProjectFilters;
  categories: ExplorerCategory[];
  techOptions: string[];
  activeCount: number;
  ids: { category: string; tech: string; stage: string; sort: string };
  onApply: (draft: SheetDraft) => void;
  onClearAll: () => void;
}

function MobileFilterSheet({
  filters,
  categories,
  techOptions,
  activeCount,
  ids,
  onApply,
  onClearAll,
}: MobileFilterSheetProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<SheetDraft>(() => defaultsFromFilters(filters));
  // Navigation started from sheet content that unmounts on close can be
  // discarded by the router before it commits, so the sheet stays open
  // until the URL-driven filters catch up with the applied draft.
  const [pending, setPending] = useState<SheetDraft | null>(null);

  const [prevFilters, setPrevFilters] = useState(filters);
  if (prevFilters !== filters) {
    setPrevFilters(filters);
    if (
      pending &&
      filters.category === pending.category &&
      filters.tech === pending.tech &&
      filters.stage === pending.stage &&
      filters.sort === pending.sort
    ) {
      setPending(null);
      setOpen(false);
    }
  }

  // Safety net: never trap the sheet open if navigation stalls.
  useEffect(() => {
    if (!pending) return;
    const timer = window.setTimeout(() => {
      setPending(null);
      setOpen(false);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [pending]);

  function handleOpenChange(next: boolean) {
    if (next) setDraft(defaultsFromFilters(filters));
    else setPending(null);
    setOpen(next);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // The sheet renders through a portal inside the outer search form's
    // React tree, so stop the submit from bubbling to the outer handler
    // (which would navigate back to the unfiltered /projects URL).
    event.stopPropagation();
    // Read live form values rather than draft state so an immediate Apply
    // click can never submit stale selections.
    const data = new FormData(event.currentTarget);
    const read = (name: string, fallback: string) => {
      const value = data.get(name);
      return typeof value === "string" && value ? value : fallback;
    };
    const applied: SheetDraft = {
      category: read("category", draft.category),
      tech: read("tech", draft.tech),
      stage: read("stage", draft.stage),
      sort: read("sort", draft.sort) as ProjectSort,
    };
    const current = defaultsFromFilters(filters);
    const unchanged =
      applied.category === current.category &&
      applied.tech === current.tech &&
      applied.stage === current.stage &&
      applied.sort === current.sort;
    onApply(applied);
    if (unchanged) setOpen(false);
    else setPending(applied);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button type="button" variant="secondary" size="md" className="md:hidden">
          <SlidersHorizontal aria-hidden="true" className="size-4" />
          Filters
          {activeCount > 0 ? (
            <Badge variant="accent" className="ml-0.5 h-5 px-1.5">
              {activeCount}
            </Badge>
          ) : null}
        </Button>
      </DialogTrigger>
      <DialogContent className="p-6">
        <DialogHeader>
          <DialogTitle>Filter projects</DialogTitle>
          <DialogDescription>
            Narrow the explorer by category, technology, stage, or sort order.
          </DialogDescription>
        </DialogHeader>

        <form
          method="get"
          action="/projects"
          onSubmit={handleSubmit}
          className="mt-5 flex flex-col gap-4"
        >
          {filters.q ? <input type="hidden" name="q" value={filters.q} /> : null}
          {filters.view === "list" ? <input type="hidden" name="view" value="list" /> : null}

          <div>
            <label
              htmlFor={ids.category}
              className="font-mono text-[0.625rem] leading-none font-medium tracking-[0.1em] text-text-muted uppercase"
            >
              Category
            </label>
            <Select
              id={ids.category}
              name="category"
              value={draft.category}
              onChange={(event) =>
                setDraft((current) => ({ ...current, category: event.target.value }))
              }
              wrapperClassName="mt-2"
            >
              {categories.map((category) => (
                <option key={category.slug} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label
              htmlFor={ids.tech}
              className="font-mono text-[0.625rem] leading-none font-medium tracking-[0.1em] text-text-muted uppercase"
            >
              Technology
            </label>
            <Select
              id={ids.tech}
              name="tech"
              value={draft.tech}
              onChange={(event) =>
                setDraft((current) => ({ ...current, tech: event.target.value }))
              }
              wrapperClassName="mt-2"
            >
              <option value="all">All technologies</option>
              {techOptions.map((tech) => (
                <option key={tech} value={tech}>
                  {tech}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <label
                htmlFor={ids.stage}
                className="font-mono text-[0.625rem] leading-none font-medium tracking-[0.1em] text-text-muted uppercase"
              >
                Stage
              </label>
              <Select
                id={ids.stage}
                name="stage"
                value={draft.stage}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, stage: event.target.value }))
                }
                wrapperClassName="mt-2"
              >
                {PROJECT_STAGE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="min-w-0">
              <label
                htmlFor={ids.sort}
                className="font-mono text-[0.625rem] leading-none font-medium tracking-[0.1em] text-text-muted uppercase"
              >
                Sort
              </label>
              <Select
                id={ids.sort}
                name="sort"
                value={draft.sort}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, sort: event.target.value as ProjectSort }))
                }
                wrapperClassName="mt-2"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="mt-2 flex flex-col gap-2">
            <Button type="submit" size="md">
              Apply filters
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={() => {
                const cleared: SheetDraft = {
                  category: "all",
                  tech: "all",
                  stage: "all",
                  sort: "featured",
                };
                setDraft(cleared);
                onClearAll();
                const current = defaultsFromFilters(filters);
                if (
                  current.category === cleared.category &&
                  current.tech === cleared.tech &&
                  current.stage === cleared.stage &&
                  current.sort === cleared.sort &&
                  !filters.q
                ) {
                  setOpen(false);
                } else {
                  setPending(cleared);
                }
              }}
            >
              Clear all filters
            </Button>
          </div>
        </form>

        {filters.tech !== "all" || filters.category !== "all" ? (
          <p className="mt-4 flex flex-wrap items-center gap-1.5 font-mono text-[0.625rem] leading-none tracking-[0.06em] text-text-muted uppercase">
            Current
            {filters.category !== "all" ? <TechTag>{filters.category}</TechTag> : null}
            {filters.tech !== "all" ? <TechTag>{filters.tech}</TechTag> : null}
          </p>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
