"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Search, SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { categoryLabel, DIFFICULTY_LABELS, LEARNING_KIND_LABELS } from "@/config/labels";
import { LEARNING_DIFFICULTIES, LEARNING_KINDS } from "@/config/content";
import type { LearningFilters } from "@/features/learning/learning.schema";
import type {
  LearningDifficulty,
  LearningKind,
  LearningResourceSummaryDTO,
} from "@/features/learning/learning.types";
import { LearningCard } from "@/components/learning/learning-card";
import { Badge } from "@/components/ui/badge";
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

export interface LearningExplorerCategory {
  slug: string;
  name: string;
}

export interface LearningExplorerProps {
  filters: LearningFilters;
  resources: LearningResourceSummaryDTO[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  categories: LearningExplorerCategory[];
}

type LearningSort = LearningFilters["sort"];

interface LearningState {
  q: string;
  category: string;
  kind: string;
  difficulty: string;
  sort: LearningSort;
  page: number;
}

const KIND_OPTIONS = [
  { value: "all", label: "All kinds" },
  ...LEARNING_KINDS.map((kind) => ({ value: kind, label: LEARNING_KIND_LABELS[kind] })),
];

const DIFFICULTY_OPTIONS = [
  { value: "all", label: "All levels" },
  ...LEARNING_DIFFICULTIES.map((level) => ({
    value: level,
    label: DIFFICULTY_LABELS[level as LearningDifficulty],
  })),
];

const SORT_OPTIONS: Array<{ value: LearningSort; label: string }> = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "title", label: "Title A–Z" },
];

function buildLearningHref(state: LearningState, overrides: Partial<LearningState> = {}): string {
  const next = { ...state, ...overrides };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.category && next.category !== "all") params.set("category", next.category);
  if (next.kind && next.kind !== "all") params.set("kind", next.kind);
  if (next.difficulty && next.difficulty !== "all") params.set("difficulty", next.difficulty);
  if (next.sort && next.sort !== "newest") params.set("sort", next.sort);
  if (next.page > 1) params.set("page", String(next.page));
  const query = params.toString();
  return query ? `/learning?${query}` : "/learning";
}

function paginationItems(page: number, totalPages: number): Array<number | "ellipsis"> {
  const safeTotal = Math.max(1, Math.trunc(totalPages));
  const safePage = Math.min(Math.max(1, Math.trunc(page)), safeTotal);
  if (safeTotal <= 7) return Array.from({ length: safeTotal }, (_, i) => i + 1);
  const candidates = [...new Set([1, safePage - 1, safePage, safePage + 1, safeTotal])]
    .filter((value) => value >= 1 && value <= safeTotal)
    .sort((a, b) => a - b);
  const items: Array<number | "ellipsis"> = [];
  let previous = 0;
  for (const value of candidates) {
    if (previous !== 0) {
      if (value - previous === 2) items.push(previous + 1);
      else if (value - previous > 2) items.push("ellipsis");
    }
    items.push(value);
    previous = value;
  }
  return items;
}

/**
 * Learning hub explorer: server-rendered results from URL state (GET form
 * works without JS); this client layer adds debounced search, chips, the
 * mobile filter sheet, and pending transitions.
 */
export function LearningExplorer({
  filters,
  resources,
  total,
  page,
  pageSize,
  totalPages,
  categories,
}: LearningExplorerProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState(filters.q);
  const requestedQuery = useRef<string | null>(null);
  const searchId = useId();
  const kindId = useId();
  const difficultyId = useId();
  const sortId = useId();
  const sheetKindId = useId();
  const sheetDifficultyId = useId();
  const sheetSortId = useId();

  const state: LearningState = useMemo(
    () => ({
      q: filters.q,
      category: filters.category,
      kind: filters.kind,
      difficulty: filters.difficulty,
      sort: filters.sort,
      page: filters.page,
    }),
    [filters],
  );

  const navigate = useCallback(
    (
      overrides: Partial<LearningState>,
      options: { replace?: boolean; immediate?: boolean } = {},
    ) => {
      const href = buildLearningHref(state, overrides);
      const run = () => {
        if (options.replace) router.replace(href, { scroll: false });
        else router.push(href, { scroll: false });
      };
      if (options.immediate) run();
      else startTransition(run);
    },
    [state, router],
  );

  useEffect(() => {
    if (requestedQuery.current === filters.q) {
      requestedQuery.current = null;
      return;
    }
    setQuery(filters.q);
  }, [filters.q]);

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

  const categoryChips = useMemo(() => [{ slug: "all", name: "All" }, ...categories], [categories]);
  const hasActive =
    Boolean(filters.q) ||
    filters.category !== "all" ||
    filters.kind !== "all" ||
    filters.difficulty !== "all";
  const activeControlCount =
    (filters.category !== "all" ? 1 : 0) +
    (filters.kind !== "all" ? 1 : 0) +
    (filters.difficulty !== "all" ? 1 : 0);

  const activeChips: Array<{ key: string; label: string; clear: Partial<LearningState> }> = [];
  if (filters.q)
    activeChips.push({ key: "q", label: `Search: “${filters.q}”`, clear: { q: "", page: 1 } });
  if (filters.category !== "all")
    activeChips.push({
      key: "category",
      label: `Category: ${categoryLabel(categories, filters.category)}`,
      clear: { category: "all", page: 1 },
    });
  if (filters.kind !== "all")
    activeChips.push({
      key: "kind",
      label: `Kind: ${LEARNING_KIND_LABELS[filters.kind as LearningKind] ?? filters.kind}`,
      clear: { kind: "all", page: 1 },
    });
  if (filters.difficulty !== "all")
    activeChips.push({
      key: "difficulty",
      label: `Level: ${DIFFICULTY_LABELS[filters.difficulty as LearningDifficulty] ?? filters.difficulty}`,
      clear: { difficulty: "all", page: 1 },
    });

  const clearAllHref = buildLearningHref(state, {
    q: "",
    category: "all",
    kind: "all",
    difficulty: "all",
    page: 1,
  });

  function applySelect(name: "kind" | "difficulty" | "sort", value: string) {
    const overrides: Partial<LearningState> = { page: 1 };
    if (name === "kind") overrides.kind = value;
    else if (name === "difficulty") overrides.difficulty = value;
    else overrides.sort = value as LearningSort;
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

  const startIndex = total === 0 ? 0 : (page - 1) * pageSize;
  const endIndex = total === 0 ? 0 : Math.min(startIndex + resources.length, total);
  const items = paginationItems(page, totalPages);
  const pageHref = (target: number) => buildLearningHref(state, { page: target });

  return (
    <div>
      <div className="border-y border-border py-5">
        <div className="flex flex-col gap-4">
          <div
            role="group"
            aria-label="Filter learning resources by category"
            className="-mx-[clamp(20px,4vw,64px)] flex [scrollbar-width:none] items-center gap-2 overflow-x-auto px-[clamp(20px,4vw,64px)] pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
          >
            {categoryChips.map((category) => {
              const active = filters.category === category.slug;
              return (
                <Link
                  key={category.slug}
                  href={buildLearningHref(state, { category: category.slug, page: 1 })}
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

          <form
            method="get"
            action="/learning"
            onSubmit={handleSearchSubmit}
            role="search"
            aria-label="Search and filter learning resources"
            className="flex flex-col gap-3 md:flex-row md:items-center"
          >
            <div className="relative min-w-0 flex-1">
              <label htmlFor={searchId} className="sr-only">
                Search learning resources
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
                placeholder="Search notes, roadmaps, tutorials…"
                maxLength={100}
                autoComplete="off"
                className="pl-10"
              />
            </div>

            <div className="hidden min-w-0 items-center gap-2 md:flex">
              <label htmlFor={kindId} className="sr-only">
                Kind
              </label>
              <Select
                id={kindId}
                name="kind"
                value={filters.kind}
                onChange={(e) => applySelect("kind", e.target.value)}
                wrapperClassName="w-[10rem]"
              >
                {KIND_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>

              <label htmlFor={difficultyId} className="sr-only">
                Difficulty
              </label>
              <Select
                id={difficultyId}
                name="difficulty"
                value={filters.difficulty}
                onChange={(e) => applySelect("difficulty", e.target.value)}
                wrapperClassName="w-[10rem]"
              >
                {DIFFICULTY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>

              <label htmlFor={sortId} className="sr-only">
                Sort resources
              </label>
              <Select
                id={sortId}
                name="sort"
                value={filters.sort}
                onChange={(e) => applySelect("sort", e.target.value)}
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
              <MobileLearningSheet
                filters={filters}
                state={state}
                activeCount={activeControlCount}
                ids={{ kind: sheetKindId, difficulty: sheetDifficultyId, sort: sheetSortId }}
                onApply={(draft) => navigate({ ...draft, page: 1 }, { immediate: true })}
                onClearAll={() =>
                  navigate(
                    {
                      q: "",
                      category: "all",
                      kind: "all",
                      difficulty: "all",
                      sort: "newest",
                      page: 1,
                    },
                    { immediate: true },
                  )
                }
              />
            </div>
          </form>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-wrap items-center gap-2" aria-label="Active filters">
              {activeChips.length > 0 ? (
                <>
                  {activeChips.map((chip) => (
                    <Link
                      key={chip.key}
                      href={buildLearningHref(state, chip.clear)}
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
                ? "0 resources"
                : `Showing ${startIndex + 1}–${endIndex} of ${total} ${total === 1 ? "resource" : "resources"}`}
              {pending ? <span className="ml-2 text-accent-text">Updating…</span> : null}
            </p>
          </div>
        </div>
      </div>

      <div
        aria-busy={pending || undefined}
        className={cn(
          "mt-8 transition-opacity duration-[var(--dur-fast)]",
          pending && "opacity-55",
        )}
      >
        {resources.length > 0 ? (
          <div className="grid min-w-0 grid-cols-1 gap-5 md:grid-cols-12 md:gap-6">
            {resources.map((resource) => (
              <LearningCard
                key={resource.id}
                resource={resource}
                categories={categories}
                className="md:col-span-6 xl:col-span-4"
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Search}
            title={hasActive ? "No resources match these filters" : "No published resources yet"}
            description={
              hasActive
                ? "Try a broader search, a different kind or level, or clear the active filters to see every resource."
                : "The first study notes are being written. Published resources will appear here once they are ready."
            }
            action={
              hasActive ? (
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

      {totalPages > 1 ? (
        <nav
          aria-label="Learning pages"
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
            {items.map((item, index) =>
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

interface SheetDraft {
  kind: string;
  difficulty: string;
  sort: LearningSort;
}

function MobileLearningSheet({
  filters,
  state,
  activeCount,
  ids,
  onApply,
  onClearAll,
}: {
  filters: LearningFilters;
  state: LearningState;
  activeCount: number;
  ids: { kind: string; difficulty: string; sort: string };
  onApply: (draft: SheetDraft) => void;
  onClearAll: () => void;
}) {
  const [open, setOpen] = useState(false);
  const defaults = useCallback(
    (): SheetDraft => ({ kind: filters.kind, difficulty: filters.difficulty, sort: filters.sort }),
    [filters.kind, filters.difficulty, filters.sort],
  );
  const [draft, setDraft] = useState<SheetDraft>(defaults);
  const [pendingDraft, setPendingDraft] = useState<SheetDraft | null>(null);
  const [prevFilters, setPrevFilters] = useState(filters);
  if (prevFilters !== filters) {
    setPrevFilters(filters);
    if (
      pendingDraft &&
      filters.kind === pendingDraft.kind &&
      filters.difficulty === pendingDraft.difficulty &&
      filters.sort === pendingDraft.sort
    ) {
      setPendingDraft(null);
      setOpen(false);
    }
  }

  useEffect(() => {
    if (!pendingDraft) return;
    const timer = window.setTimeout(() => {
      setPendingDraft(null);
      setOpen(false);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [pendingDraft]);

  function handleOpenChange(next: boolean) {
    if (next) setDraft(defaults());
    else setPendingDraft(null);
    setOpen(next);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    const data = new FormData(event.currentTarget);
    const read = (name: string, fallback: string) => {
      const value = data.get(name);
      return typeof value === "string" && value ? value : fallback;
    };
    const applied: SheetDraft = {
      kind: read("kind", draft.kind),
      difficulty: read("difficulty", draft.difficulty),
      sort: read("sort", draft.sort) as LearningSort,
    };
    onApply(applied);
    const current = defaults();
    if (
      applied.kind === current.kind &&
      applied.difficulty === current.difficulty &&
      applied.sort === current.sort
    )
      setOpen(false);
    else setPendingDraft(applied);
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
          <DialogTitle>Filter resources</DialogTitle>
          <DialogDescription>Narrow the hub by kind, level, or sort order.</DialogDescription>
        </DialogHeader>

        <form
          method="get"
          action="/learning"
          onSubmit={handleSubmit}
          className="mt-5 flex flex-col gap-4"
        >
          {state.q ? <input type="hidden" name="q" value={state.q} /> : null}
          {state.category !== "all" ? (
            <input type="hidden" name="category" value={state.category} />
          ) : null}

          <div>
            <label
              htmlFor={ids.kind}
              className="font-mono text-[0.625rem] leading-none font-medium tracking-[0.1em] text-text-muted uppercase"
            >
              Kind
            </label>
            <Select
              id={ids.kind}
              name="kind"
              value={draft.kind}
              onChange={(e) => setDraft((c) => ({ ...c, kind: e.target.value }))}
              wrapperClassName="mt-2"
            >
              {KIND_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <label
                htmlFor={ids.difficulty}
                className="font-mono text-[0.625rem] leading-none font-medium tracking-[0.1em] text-text-muted uppercase"
              >
                Level
              </label>
              <Select
                id={ids.difficulty}
                name="difficulty"
                value={draft.difficulty}
                onChange={(e) => setDraft((c) => ({ ...c, difficulty: e.target.value }))}
                wrapperClassName="mt-2"
              >
                {DIFFICULTY_OPTIONS.map((option) => (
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
                onChange={(e) => setDraft((c) => ({ ...c, sort: e.target.value as LearningSort }))}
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
                const cleared: SheetDraft = { kind: "all", difficulty: "all", sort: "newest" };
                setDraft(cleared);
                onClearAll();
                const current = defaults();
                if (
                  !state.q &&
                  state.category === "all" &&
                  current.kind === "all" &&
                  current.difficulty === "all" &&
                  current.sort === "newest"
                ) {
                  setOpen(false);
                } else {
                  setPendingDraft(cleared);
                }
              }}
            >
              Clear all filters
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
