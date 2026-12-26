/** Keyboard-first skip link; hidden until focused. */
export function SkipLink() {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[130] focus:inline-flex focus:h-11 focus:items-center focus:rounded-sm focus:bg-accent focus:px-4 focus:font-mono focus:text-xs focus:font-semibold focus:tracking-[0.08em] focus:text-accent-ink focus:uppercase"
    >
      Skip to content
    </a>
  );
}
