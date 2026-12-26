"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Check, Copy, Play, RotateCcw, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const DRAFT_STORAGE_KEY = "adityadev-playground-draft";
const MAX_LENGTH = 20_000;

const SAMPLE_HTML = `<section class="card">
  <h1>Hello from the playground</h1>
  <p>Edit the panes, press Run, and watch the preview + console.</p>
  <button id="pulse" type="button">Pulse</button>
</section>`;

const SAMPLE_CSS = `.card {
  font-family: system-ui, sans-serif;
  padding: 24px;
  border-radius: 12px;
  background: linear-gradient(135deg, #eef6df, #e6f2fb);
  color: #14210f;
}
.card h1 { margin: 0 0 8px; font-size: 22px; }
button {
  margin-top: 12px;
  padding: 8px 16px;
  border: 0;
  border-radius: 999px;
  background: #5f8f1f;
  color: #fff;
  cursor: pointer;
}`;

const SAMPLE_JS = `const heading = document.querySelector('h1');
console.log('Playground ready:', heading ? heading.textContent : '(no heading)');

document.getElementById('pulse')?.addEventListener('click', () => {
  console.info('Button clicked at', new Date().toLocaleTimeString());
});`;

type EditorTab = "html" | "css" | "js";

interface ConsoleLine {
  id: number;
  level: "log" | "info" | "warn" | "error" | "debug";
  text: string;
}

interface Draft {
  html: string;
  css: string;
  js: string;
}

function loadDraft(): Draft {
  const fallback = { html: SAMPLE_HTML, css: SAMPLE_CSS, js: SAMPLE_JS };
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<Draft>;
    return {
      html: typeof parsed.html === "string" ? parsed.html.slice(0, MAX_LENGTH) : fallback.html,
      css: typeof parsed.css === "string" ? parsed.css.slice(0, MAX_LENGTH) : fallback.css,
      js: typeof parsed.js === "string" ? parsed.js.slice(0, MAX_LENGTH) : fallback.js,
    };
  } catch {
    return fallback;
  }
}

/**
 * Sandboxed HTML/CSS/JS playground. User code only ever runs inside the
 * `/lab/frame` iframe (opaque origin, `sandbox="allow-scripts"`, deny-all
 * CSP): no network, no cookies, no parent DOM access. The frame is remounted
 * on Reset/Recover, which is also how an infinite loop is abandoned.
 */
export function Playground() {
  const [tab, setTab] = useState<EditorTab>("html");
  const [draft, setDraft] = useState<Draft>(() =>
    typeof window === "undefined"
      ? { html: SAMPLE_HTML, css: SAMPLE_CSS, js: SAMPLE_JS }
      : loadDraft(),
  );
  const [lines, setLines] = useState<ConsoleLine[]>([]);
  const [status, setStatus] = useState("Ready — press Run to execute in the sandbox.");
  const [copied, setCopied] = useState(false);
  const [frameKey, setFrameKey] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const lineId = useRef(0);
  const frameReady = useRef(false);
  const pendingRun = useRef<{ html: string; css: string; js: string; runId: string } | null>(null);
  const runCounter = useRef(0);
  const panelId = useId();
  const consoleRef = useRef<HTMLDivElement>(null);

  // Debounced local draft autosave (localStorage only — never sent anywhere).
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
      } catch {
        // Storage may be unavailable; editing still works.
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [draft]);

  const appendLine = useCallback((level: ConsoleLine["level"], text: string) => {
    lineId.current += 1;
    const id = lineId.current;
    setLines((previous) => [...previous.slice(-99), { id, level, text }]);
  }, []);

  // Frame → parent messages (origin + source validated).
  useEffect(() => {
    function onMessage(event: MessageEvent) {
      // The frame runs in an opaque origin (sandbox without allow-same-origin),
      // so its messages arrive with origin "null"; the strict source check
      // below is the real sender validation.
      if (event.origin !== "null" && event.origin !== window.location.origin) return;
      const frame = iframeRef.current?.contentWindow;
      if (!frame || event.source !== frame) return;
      const data = event.data as {
        type?: unknown;
        kind?: unknown;
        level?: unknown;
        text?: unknown;
      } | null;
      if (!data || data.type !== "playground:frame") return;
      if (data.kind === "ready") {
        frameReady.current = true;
        if (pendingRun.current) {
          const pending = pendingRun.current;
          pendingRun.current = null;
          // "*" target: the sandbox frame has an opaque origin, so a specific
          // targetOrigin would silently drop the message. The frame validates
          // event.origin against its ancestor origin before acting.
          frame.postMessage({ type: "playground:run", ...pending }, "*");
        }
        return;
      }
      if (data.kind === "console" && typeof data.text === "string") {
        const level = ["log", "info", "warn", "error", "debug"].includes(String(data.level))
          ? (data.level as ConsoleLine["level"])
          : "log";
        appendLine(level, data.text);
      } else if (data.kind === "done") {
        setStatus("Run finished in the sandbox.");
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [appendLine]);

  // Keep the newest console line visible.
  useEffect(() => {
    const node = consoleRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [lines.length]);

  const run = useCallback(() => {
    setLines([]);
    setStatus("Running in sandbox…");
    const frame = iframeRef.current?.contentWindow;
    if (!frame) {
      setStatus("Frame is still loading — try Run again in a moment.");
      return;
    }
    runCounter.current += 1;
    const payload = {
      type: "playground:run",
      runId: `run-${runCounter.current}`,
      html: draft.html,
      css: draft.css,
      js: draft.js,
    };
    if (frameReady.current) {
      frame.postMessage(payload, "*");
    } else {
      // Frame runtime has not announced readiness yet; flush on `ready`.
      pendingRun.current = payload;
    }
  }, [draft]);

  const reset = useCallback(() => {
    setDraft({ html: SAMPLE_HTML, css: SAMPLE_CSS, js: SAMPLE_JS });
    setLines([]);
    setStatus("Reset to the sample. Press Run to execute.");
    frameReady.current = false;
    pendingRun.current = null;
    setFrameKey((key) => key + 1); // fresh frame: also recovers from a stuck loop
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage failures.
    }
  }, []);

  async function copyDocument() {
    const doc = `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8" />\n<style>\n${draft.css}\n</style>\n</head>\n<body>\n${draft.html}\n<script>\n${draft.js}\n<\/script>\n</body>\n</html>`;
    try {
      await navigator.clipboard.writeText(doc);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  function handleEditorShortcut(event: React.KeyboardEvent<HTMLDivElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      run();
    }
  }

  const tabs: Array<{ value: EditorTab; label: string }> = [
    { value: "html", label: "HTML" },
    { value: "css", label: "CSS" },
    { value: "js", label: "JavaScript" },
  ];

  return (
    <div className="rounded-md border border-border bg-surface-1">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 md:px-5">
        <div className="flex items-center gap-2">
          <p className="font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-accent-violet uppercase">
            Playground
          </p>
          <Badge variant="experiment">Sandboxed</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" onClick={run}>
            <Play aria-hidden="true" className="size-3.5" />
            Run
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={reset}>
            <RotateCcw aria-hidden="true" className="size-3.5" />
            Reset
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={copyDocument}>
            {copied ? (
              <Check aria-hidden="true" className="size-3.5" />
            ) : (
              <Copy aria-hidden="true" className="size-3.5" />
            )}
            {copied ? "Copied" : "Copy HTML"}
          </Button>
        </div>
      </div>

      <div onKeyDown={handleEditorShortcut}>
        <div
          role="tablist"
          aria-label="Playground editors"
          className="flex gap-1 border-b border-border px-3 pt-3 md:px-4"
        >
          {tabs.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              role="tab"
              id={`${panelId}-tab-${value}`}
              aria-selected={tab === value}
              aria-controls={`${panelId}-panel-${value}`}
              onClick={() => setTab(value)}
              className={cn(
                "inline-flex min-h-10 items-center rounded-t-sm px-4 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.1em] uppercase transition-colors",
                tab === value
                  ? "bg-surface-2 text-accent-violet"
                  : "text-text-muted hover:text-text",
              )}
            >
              {label}
            </button>
          ))}
          <span className="ml-auto hidden self-center font-mono text-[0.625rem] tracking-[0.08em] text-text-muted uppercase sm:inline">
            Ctrl/⌘ + Enter to run
          </span>
        </div>

        <div className="grid min-w-0 lg:grid-cols-2">
          <div className="min-w-0 border-b border-border lg:border-r lg:border-b-0">
            {tabs.map(({ value, label }) => (
              <div
                key={value}
                role="tabpanel"
                id={`${panelId}-panel-${value}`}
                aria-labelledby={`${panelId}-tab-${value}`}
                hidden={tab !== value}
              >
                <label htmlFor={`${panelId}-${value}`} className="sr-only">
                  {label} editor
                </label>
                <textarea
                  id={`${panelId}-${value}`}
                  value={draft[value]}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, [value]: event.target.value }))
                  }
                  maxLength={MAX_LENGTH}
                  spellCheck={false}
                  autoComplete="off"
                  placeholder={`${label} goes here…`}
                  className="h-64 w-full resize-y bg-surface-2 px-4 py-3 font-mono text-[0.8125rem] leading-relaxed text-text caret-[var(--accent-violet)] outline-none placeholder:text-text-faint lg:h-80"
                />
              </div>
            ))}
            <p className="border-t border-border px-4 py-2.5 font-mono text-[0.625rem] leading-relaxed tracking-[0.06em] text-text-muted uppercase">
              Draft auto-saves locally · {draft.html.length + draft.css.length + draft.js.length}/
              {(MAX_LENGTH * 3).toLocaleString()} chars · Code runs in a sandboxed frame — no
              network, cookies, or parent-page access.
            </p>
          </div>

          <div className="min-w-0 bg-surface-2">
            <iframe
              key={frameKey}
              ref={iframeRef}
              src="/lab/frame"
              title="Playground preview (sandboxed)"
              sandbox="allow-scripts"
              className="h-64 w-full bg-white lg:h-80"
            />
          </div>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="flex items-center justify-between gap-3 px-4 pt-3 md:px-5">
          <p
            aria-live="polite"
            className="font-mono text-[0.625rem] leading-none font-medium tracking-[0.1em] text-text-muted uppercase"
          >
            {status}
          </p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setLines([])}
            aria-label="Clear console"
          >
            <Trash2 aria-hidden="true" className="size-3.5" />
            Clear console
          </Button>
        </div>
        <div
          ref={consoleRef}
          role="log"
          aria-label="Playground console output"
          aria-live="polite"
          className="max-h-44 overflow-y-auto px-4 pt-2 pb-4 font-mono text-[0.8125rem] leading-relaxed md:px-5"
        >
          {lines.length === 0 ? (
            <p className="text-text-muted">Console output will appear here after a run.</p>
          ) : (
            <ul className="space-y-1">
              {lines.map((line) => (
                <li
                  key={line.id}
                  className={cn(
                    "break-words whitespace-pre-wrap",
                    line.level === "error" && "text-danger",
                    line.level === "warn" && "text-warning",
                    line.level === "info" && "text-accent-cyan",
                    line.level === "debug" && "text-text-muted",
                    line.level === "log" && "text-text-secondary",
                  )}
                >
                  <span className="mr-2 font-semibold tracking-[0.06em] uppercase opacity-70">
                    {line.level}
                  </span>
                  {line.text}
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="border-t border-border px-4 py-2.5 text-xs leading-relaxed text-text-muted md:px-5">
          Stuck in a loop? Reset remounts the sandbox frame and abandons any runaway script.
        </p>
      </div>
    </div>
  );
}
