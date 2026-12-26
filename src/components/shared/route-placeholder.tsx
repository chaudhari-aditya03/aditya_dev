import Link from "next/link";
import { ArrowLeft, Clock3 } from "lucide-react";
import { AccentText } from "@/components/shared/accent-text";
import { buttonStyles } from "@/components/ui/button";
import { StatusPill } from "@/components/ui/badge";

export interface RoutePlaceholderProps {
  /** Two-digit section index, e.g. "04". */
  index: string;
  label: string;
  title: string;
  description: string;
}

/**
 * Honest in-progress room used until a feature milestone replaces the route.
 * It never fakes content and keeps navigation working during the build-out.
 */
export function RoutePlaceholder({ index, label, title, description }: RoutePlaceholderProps) {
  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      <section className="container-page section-pad-dense">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-3">
            <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
              <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
              {index} / {label}
            </p>
            <StatusPill status="limited">In progress</StatusPill>
          </div>

          <h1 className="type-display-sans-1 mt-6 text-balance text-text">
            <AccentText text={title} />
          </h1>

          <p className="mt-5 max-w-[54ch] text-body-lg leading-relaxed text-text-secondary">
            {description}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/" className={buttonStyles({ size: "lg" })}>
              <ArrowLeft aria-hidden="true" className="size-4" />
              Back to the desk
            </Link>
            <span className="inline-flex items-center gap-2 font-mono text-[0.6875rem] leading-none tracking-[0.08em] text-text-muted uppercase">
              <Clock3 aria-hidden="true" className="size-3.5" />
              This room is being fitted out
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
