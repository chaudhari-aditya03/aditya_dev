"use client";

import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from "react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  ArrowDown,
  ArrowUp,
  CornerDownLeft,
  FileText,
  FlaskConical,
  FolderGit2,
  GraduationCap,
  House,
  Loader2,
  Moon,
  Newspaper,
  Search,
} from "lucide-react";
import { ALL_PAGE_LINKS, type NavItem } from "@/config/navigation";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";

export const SEARCH_MIN_QUERY_LENGTH = 2;
const SEARCH_DEBOUNCE_MS = 220;

export type SearchResultKind = "project" | "article" | "learning" | "experiment";

export interface SearchResultItem {
  kind: SearchResultKind;
  title: string;
  href: string;
  meta: string;
  isSample: boolean;
}

interface SearchApiResponse {
  ok: boolean;
  results?: SearchResultItem[];
  error?: string;
}

interface CommandPaletteContextValue {
  open: boolean;
  openPalette: (returnFocusTo?: HTMLElement | null) => void;
}

const CommandPaletteContext = createContext<CommandPaletteContextValue | null>(null);

/** Access the global command palette open state (inside `CommandPaletteProvider`). */
export function useCommandPalette(): CommandPaletteContextValue {
  const context = useContext(CommandPaletteContext);
  if (!context) {
    throw new Error("useCommandPalette must be used inside CommandPaletteProvider");
  }
  return context;
}

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  hint: string;
  icon: "page" | "action" | SearchResultKind;
  onSelect: () => void;
}

const RESULT_GROUP_LABELS: Record<SearchResultKind, string> = {
  project: "Projects",
  article: "Journal",
  learning: "Learning",
  experiment: "Lab experiments",
};

function itemIcon(kind: PaletteItem["icon"]) {
  switch (kind) {
    case "page":
      return House;
    case "action":
      return Moon;
    case "project":
      return FolderGit2;
    case "article":
      return Newspaper;
    case "learning":
      return GraduationCap;
    case "experiment":
      return FlaskConical;
    default:
      return FileText;
  }
}

function matchesPage(item: NavItem, needle: string): boolean {
  if (!needle) return true;
  return (
    item.label.toLowerCase().includes(needle) ||
    item.description.toLowerCase().includes(needle) ||
    item.href.toLowerCase().includes(needle)
  );
}

function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const { setTheme, resolvedTheme } = useTheme();
  const [query, setQuery] = useState("");
  const [remoteResults, setRemoteResults] = useState<SearchResultItem[]>([]);
  const [remoteStatus, setRemoteStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [activeIndex, setActiveIndex] = useState(0);

  const trimmedQuery = query.replace(/\s+/g, " ").trim();
  const needle = trimmedQuery.toLowerCase();

  // Debounced public-content search; aborts stale requests and ignores short queries.
  useEffect(() => {
    if (trimmedQuery.length < SEARCH_MIN_QUERY_LENGTH) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(trimmedQuery)}`, {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
        const payload = (await response.json().catch(() => null)) as SearchApiResponse | null;
        if (!response.ok || !payload?.ok || !Array.isArray(payload.results)) {
          throw new Error(payload?.error ?? "Search failed");
        }
        setRemoteResults(payload.results);
        setRemoteStatus("ready");
      } catch {
        if (controller.signal.aborted) return;
        setRemoteResults([]);
        setRemoteStatus("error");
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [trimmedQuery]);

  const items = useMemo<PaletteItem[]>(() => {
    const closeAndNavigate = (href: string) => {
      onOpenChange(false);
      router.push(href);
    };

    const list: PaletteItem[] = [];
    for (const link of ALL_PAGE_LINKS) {
      if (!matchesPage(link, needle)) continue;
      list.push({
        id: `page-${link.icon}`,
        group: "Jump to",
        label: link.label,
        hint: link.description,
        icon: "page",
        onSelect: () => closeAndNavigate(link.href),
      });
    }

    if (!needle || "toggle theme dark light appearance".includes(needle)) {
      const isDark = resolvedTheme !== "light";
      list.push({
        id: "action-toggle-theme",
        group: "Actions",
        label: isDark ? "Switch to light theme" : "Switch to dark theme",
        hint: "Appearance",
        icon: "action",
        onSelect: () => {
          setTheme(isDark ? "light" : "dark");
          onOpenChange(false);
        },
      });
    }

    if (trimmedQuery.length >= SEARCH_MIN_QUERY_LENGTH && remoteResults.length > 0) {
      for (const result of remoteResults) {
        list.push({
          id: `result-${result.kind}-${result.href}`,
          group: RESULT_GROUP_LABELS[result.kind],
          label: result.title,
          hint: result.isSample ? `${result.meta} · Sample` : result.meta,
          icon: result.kind,
          onSelect: () => closeAndNavigate(result.href),
        });
      }
    }

    return list;
  }, [needle, onOpenChange, remoteResults, resolvedTheme, router, setTheme, trimmedQuery]);

  const clampedActive = items.length === 0 ? -1 : Math.min(activeIndex, items.length - 1);

  const runActive = useCallback(() => {
    if (clampedActive < 0) return;
    items[clampedActive]?.onSelect();
  }, [clampedActive, items]);

  function handleInputKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (items.length === 0) return;
      setActiveIndex((current) => (current + 1) % items.length);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (items.length === 0) return;
      setActiveIndex((current) => (current <= 0 ? items.length - 1 : current - 1));
      return;
    }
    if (event.key === "Home" && items.length > 0) {
      event.preventDefault();
      setActiveIndex(0);
      return;
    }
    if (event.key === "End" && items.length > 0) {
      event.preventDefault();
      setActiveIndex(items.length - 1);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      runActive();
    }
  }

  const isSearching = remoteStatus === "loading";
  const activeId = clampedActive >= 0 ? `palette-option-${clampedActive}` : undefined;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="w-[min(40rem,calc(100vw-2rem))] overflow-hidden p-0"
        aria-describedby="command-palette-help"
      >
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <DialogDescription className="sr-only">
          Search pages and published projects, journal entries, learning resources, and experiments.
        </DialogDescription>

        <div className="flex items-center gap-3 border-b border-border px-4">
          <Search aria-hidden="true" className="size-4 shrink-0 text-text-muted" />
          <label htmlFor="command-palette-input" className="sr-only">
            Search the workspace
          </label>
          <input
            id="command-palette-input"
            autoFocus
            value={query}
            onChange={(event) => {
              const next = event.target.value;
              setQuery(next);
              setActiveIndex(0);
              if (next.trim().length < SEARCH_MIN_QUERY_LENGTH) {
                setRemoteResults([]);
                setRemoteStatus("idle");
              } else {
                setRemoteStatus("loading");
              }
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Search pages, projects, notes, experiments…"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            maxLength={80}
            role="combobox"
            aria-expanded="true"
            aria-controls="command-palette-listbox"
            aria-activedescendant={activeId}
            aria-autocomplete="list"
            className="min-h-13 min-w-0 flex-1 bg-transparent text-[0.9375rem] text-text placeholder:text-text-faint focus-visible:outline-none"
          />
          {isSearching ? (
            <Loader2
              aria-hidden="true"
              className="size-4 shrink-0 animate-spin text-text-muted motion-reduce:animate-none"
            />
          ) : (
            <Kbd className="hidden sm:inline-flex">Esc</Kbd>
          )}
        </div>

        <div className="max-h-[min(60dvh,26rem)] overflow-y-auto overscroll-contain p-2">
          <div
            id="command-palette-listbox"
            role="listbox"
            aria-label="Command palette results"
            className="flex flex-col gap-0.5"
          >
            {items.map((item, index) => {
              const Icon = itemIcon(item.icon);
              const isActive = index === clampedActive;
              const showGroup = index === 0 || items[index - 1]?.group !== item.group;
              return (
                <div key={item.id} className="contents">
                  {showGroup ? (
                    <p
                      role="presentation"
                      className="mt-2 px-2.5 pt-1 pb-1.5 font-mono text-[0.625rem] leading-none font-medium tracking-[0.14em] text-text-muted uppercase first:mt-0"
                    >
                      {item.group}
                    </p>
                  ) : null}
                  <button
                    id={`palette-option-${index}`}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onMouseEnter={() => setActiveIndex(index)}
                    onFocus={() => setActiveIndex(index)}
                    onClick={() => item.onSelect()}
                    className={cn(
                      "flex min-h-12 w-full items-center gap-3 rounded-sm px-2.5 py-2 text-left transition-colors duration-[var(--dur-fast)]",
                      isActive
                        ? "bg-surface-2 text-text"
                        : "text-text-secondary hover:bg-surface-2/60",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-sm border border-border",
                        isActive
                          ? "border-accent-line text-accent-text"
                          : "bg-surface-1 text-text-muted",
                      )}
                    >
                      <Icon className="size-4" strokeWidth={1.6} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-inherit">
                        {item.label}
                      </span>
                      <span className="block truncate text-xs text-text-muted">{item.hint}</span>
                    </span>
                    {isActive ? (
                      <CornerDownLeft
                        aria-hidden="true"
                        className="size-3.5 shrink-0 text-text-muted"
                      />
                    ) : null}
                  </button>
                </div>
              );
            })}
          </div>

          {items.length === 0 ? (
            <div className="px-4 py-10 text-center">
              {isSearching ? (
                <p className="text-sm text-text-secondary">Searching published content…</p>
              ) : remoteStatus === "error" ? (
                <p className="text-sm text-text-secondary" role="alert">
                  Search is unavailable right now. Try a page link above, or retry in a moment.
                </p>
              ) : trimmedQuery.length === 1 ? (
                <p className="text-sm text-text-secondary">
                  Keep typing — enter at least {SEARCH_MIN_QUERY_LENGTH} characters to search
                  published content.
                </p>
              ) : (
                <p className="text-sm text-text-secondary">
                  No matches for “{trimmedQuery || "your search"}”. Try a project, technology, or
                  topic name.
                </p>
              )}
            </div>
          ) : null}
        </div>

        <div
          id="command-palette-help"
          className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border bg-surface-2/50 px-4 py-3 font-mono text-[0.625rem] leading-none tracking-[0.06em] text-text-muted uppercase"
        >
          <span className="inline-flex items-center gap-1.5">
            <Kbd>
              <ArrowUp aria-hidden="true" className="size-3" />
            </Kbd>
            <Kbd>
              <ArrowDown aria-hidden="true" className="size-3" />
            </Kbd>
            Navigate
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Kbd>
              <CornerDownLeft aria-hidden="true" className="size-3" />
            </Kbd>
            Open
          </span>
          <span className="ml-auto hidden items-center gap-1.5 text-text-faint sm:inline-flex">
            Public content only
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Global command palette: owns open state, registers the ⌘K / Ctrl+K shortcut,
 * and renders the dialog once. Rendered in the public portfolio shell.
 */
export function CommandPaletteProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const openPalette = useCallback((returnFocusTo?: HTMLElement | null) => {
    returnFocusRef.current =
      returnFocusTo ??
      (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setOpen(true);
  }, []);

  // Unmounting the palette resets its query; when closed, return focus to the
  // element that opened it (trigger click or keyboard shortcut).
  useEffect(() => {
    if (open) return;
    const target = returnFocusRef.current;
    returnFocusRef.current = null;
    if (target?.isConnected) target.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (open) setOpen(false);
        else openPalette();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, openPalette]);

  const value = useMemo<CommandPaletteContextValue>(
    () => ({ open, openPalette }),
    [open, openPalette],
  );

  return (
    <CommandPaletteContext.Provider value={value}>
      {children}
      {open ? <CommandPalette open onOpenChange={setOpen} /> : null}
    </CommandPaletteContext.Provider>
  );
}

/** Small ⌘K trigger for headers and sheets. */
export function CommandPaletteTrigger({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const { openPalette } = useCommandPalette();
  return (
    <button
      type="button"
      onClick={(event) => openPalette(event.currentTarget)}
      aria-label="Open command palette ⌘K"
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-pill border border-border bg-surface-1/60 px-3 text-text-secondary",
        "transition-colors duration-[var(--dur-fast)] hover:border-border-strong hover:bg-surface-2 hover:text-text",
        className,
      )}
    >
      <Search aria-hidden="true" className="size-4" strokeWidth={1.75} />
      {compact ? null : (
        <span className="hidden items-center gap-1.5 font-mono text-[0.625rem] leading-none tracking-[0.08em] text-text-muted uppercase xl:inline-flex">
          <Kbd>⌘K</Kbd>
        </span>
      )}
      {compact ? <span className="sr-only">Search workspace</span> : null}
    </button>
  );
}
