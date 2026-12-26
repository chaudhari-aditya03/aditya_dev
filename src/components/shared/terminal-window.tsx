"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  resolveTerminalInput,
  type TerminalExchange,
  type TerminalLineTone,
  type TerminalSnapshot,
} from "@/features/home/terminal";

const toneClassName: Record<TerminalLineTone, string> = {
  default: "text-terminal-text",
  // Terminal surfaces stay dark in both themes, so data/accent tones use the
  // fixed terminal palette (theme-adaptive cyan/lime would fail contrast in
  // light theme on the dark terminal background).
  data: "text-terminal-data",
  muted: "text-terminal-muted",
  accent: "text-terminal-accent",
};

export interface TerminalWindowProps {
  /** Server-built read-only command registry and initial session. */
  snapshot: TerminalSnapshot;
  /** `hero` keeps a compact window; `full` is for the Lab terminal panel. */
  variant?: "hero" | "full";
  className?: string;
}

/**
 * Read-only terminal window: renders the server-provided initial session as
 * static HTML, then adds local command input, history (↑/↓), and chips.
 * Never performs network requests or exposes private data.
 */
export function TerminalWindow({ snapshot, variant = "hero", className }: TerminalWindowProps) {
  const inputId = useId();
  const hintId = `${inputId}-hint`;
  const outputRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastLengthRef = useRef(snapshot.initial.length);

  const [history, setHistory] = useState<TerminalExchange[]>(() => snapshot.initial);
  const [input, setInput] = useState("");
  const [submitted, setSubmitted] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);

  function runCommand(raw: string) {
    const result = resolveTerminalInput(snapshot, raw);
    if (result.kind === "noop") return;
    const command = raw.replace(/\s+/g, " ").trim();
    if (result.kind === "clear") {
      setHistory([]);
      setInput("");
      setHistoryIndex(null);
      inputRef.current?.focus();
      return;
    }
    setHistory((previous) => [...previous, result.exchange]);
    setSubmitted((previous) => {
      if (!command) return previous;
      const next = previous[previous.length - 1] === command ? previous : [...previous, command];
      return next.slice(-40);
    });
    setInput("");
    setHistoryIndex(null);
    inputRef.current?.focus();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    runCommand(input);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowUp") {
      if (submitted.length === 0) return;
      event.preventDefault();
      const nextIndex =
        historyIndex === null ? submitted.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIndex);
      setInput(submitted[nextIndex] ?? "");
      return;
    }
    if (event.key === "ArrowDown") {
      if (historyIndex === null) return;
      event.preventDefault();
      if (historyIndex >= submitted.length - 1) {
        setHistoryIndex(null);
        setInput("");
      } else {
        const nextIndex = historyIndex + 1;
        setHistoryIndex(nextIndex);
        setInput(submitted[nextIndex] ?? "");
      }
      return;
    }
    if (event.key === "Escape" && input.length > 0) {
      event.preventDefault();
      setInput("");
      setHistoryIndex(null);
    }
  }

  // Keep the newest output visible after a command; reset quietly on clear.
  useEffect(() => {
    const node = outputRef.current;
    if (!node) return;
    if (history.length > lastLengthRef.current) {
      node.scrollTop = node.scrollHeight;
    } else if (history.length === 0) {
      node.scrollTop = 0;
    }
    lastLengthRef.current = history.length;
  }, [history.length]);

  return (
    <section
      aria-label="Interactive terminal"
      className={cn(
        "flex min-w-0 flex-col overflow-hidden rounded-[14px] border border-terminal-border bg-terminal text-terminal-text shadow-float",
        className,
      )}
    >
      <header className="flex h-11 shrink-0 items-center gap-3 border-b border-terminal-border px-3 pl-4">
        <span aria-hidden="true" className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-accent" />
          <span className="size-2 rounded-full bg-accent-cyan" />
          <span className="size-2 rounded-full bg-terminal-muted/60" />
        </span>
        <p className="min-w-0 flex-1 truncate font-mono text-[0.6875rem] leading-none tracking-[0.06em] text-terminal-muted">
          {snapshot.host} — zsh
        </p>
        <button
          type="button"
          onClick={() => runCommand("clear")}
          aria-label="Clear terminal output"
          title="Clear terminal output"
          className="-mr-1 inline-flex size-9 shrink-0 items-center justify-center rounded-sm text-terminal-muted transition-colors duration-[var(--dur-fast)] hover:bg-terminal-border/60 hover:text-terminal-text"
        >
          <RotateCcw aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
        </button>
      </header>

      <div
        ref={outputRef}
        role="log"
        aria-live="polite"
        aria-label="Terminal output"
        tabIndex={0}
        className={cn(
          "overflow-y-auto overscroll-contain px-4 py-3 font-mono text-[0.8125rem] leading-[1.7] focus-visible:-outline-offset-2",
          variant === "hero" ? "h-[208px] sm:h-[240px] lg:h-[288px]" : "h-[300px] md:h-[380px]",
        )}
      >
        {history.length === 0 ? (
          <p className="text-terminal-muted">
            Output cleared. Type <span className="text-terminal-data">help</span> and press Enter.
          </p>
        ) : null}
        {history.map((exchange, index) => (
          <div key={`${index}-${exchange.command}`} className="mb-2 last:mb-0">
            <p className="break-words">
              <span aria-hidden="true" className="mr-1.5 text-accent">
                $
              </span>
              <span className="text-terminal-text">{exchange.command}</span>
            </p>
            {exchange.lines.map((line, lineIndex) => (
              <p
                key={`${lineIndex}-${line.text}`}
                className={cn(
                  "break-words whitespace-pre-wrap",
                  toneClassName[line.tone ?? "default"],
                )}
              >
                {line.text}
              </p>
            ))}
          </div>
        ))}
      </div>

      <div className="flex shrink-0 items-center gap-2 border-t border-terminal-border px-3 py-2">
        <span className="hidden shrink-0 font-mono text-[0.625rem] leading-none tracking-[0.12em] text-terminal-muted uppercase sm:inline">
          Run
        </span>
        <div className="flex min-w-0 flex-1 [scrollbar-width:none] gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {snapshot.chips.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => runCommand(chip)}
              aria-label={`Run ${chip}`}
              className="inline-flex min-h-11 shrink-0 items-center rounded-pill border border-terminal-border px-3 font-mono text-[0.6875rem] leading-none tracking-[0.04em] text-terminal-text transition-colors duration-[var(--dur-fast)] hover:border-accent-line hover:text-accent-text active:bg-terminal-border/60"
            >
              {chip}
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex min-h-12 shrink-0 items-center gap-2 border-t border-terminal-border px-4"
      >
        <span aria-hidden="true" className="font-mono text-[0.8125rem] text-accent">
          $
        </span>
        <label htmlFor={inputId} className="sr-only">
          Terminal command
        </label>
        <input
          ref={inputRef}
          id={inputId}
          value={input}
          onChange={(event) => {
            setInput(event.target.value);
            setHistoryIndex(null);
          }}
          onKeyDown={handleKeyDown}
          placeholder="type a command…"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="send"
          maxLength={120}
          aria-describedby={hintId}
          className="min-h-11 min-w-0 flex-1 bg-transparent font-mono text-[0.8125rem] text-terminal-text caret-[var(--accent)] placeholder:text-terminal-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
        />
        <button type="submit" className="sr-only">
          Run command
        </button>
        <p id={hintId} className="sr-only">
          Press Enter to run a command. Use the Up and Down arrow keys for command history.
        </p>
      </form>
    </section>
  );
}
