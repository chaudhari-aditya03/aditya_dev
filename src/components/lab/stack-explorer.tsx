"use client";

import { useCallback, useId, useMemo, useRef, useState } from "react";
import { Layers } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SkillDTO } from "@/features/skills/skill.service";
import { Badge } from "@/components/ui/badge";
import { Panel } from "@/components/ui/panel";

export interface StackCategory {
  slug: string;
  name: string;
  description?: string | null;
}

export interface StackExplorerProps {
  categories: StackCategory[];
  skills: SkillDTO[];
}

/**
 * Stack Explorer: ARIA tablist over skill categories (automatic activation,
 * arrow/Home/End keys per the tabs pattern), with a skill rail and detail
 * panel. All panels are server-rendered; without JS every panel stays
 * visible via the noscript style below.
 */
export function StackExplorer({ categories, skills }: StackExplorerProps) {
  const baseId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [activeSlug, setActiveSlug] = useState(categories[0]?.slug ?? "");
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);

  const skillsByCategory = useMemo(() => {
    const map = new Map<string, SkillDTO[]>();
    for (const category of categories) map.set(category.slug, []);
    for (const skill of skills) {
      const list = map.get(skill.categorySlug) ?? [];
      list.push(skill);
      map.set(skill.categorySlug, list);
    }
    return map;
  }, [categories, skills]);

  const activeSkills = skillsByCategory.get(activeSlug) ?? [];
  const selectedSkill =
    activeSkills.find((skill) => skill.id === selectedSkillId) ?? activeSkills[0] ?? null;

  const selectCategory = useCallback(
    (slug: string, focus = false) => {
      setActiveSlug(slug);
      setSelectedSkillId(null);
      if (focus) {
        const index = categories.findIndex((category) => category.slug === slug);
        tabRefs.current[index]?.focus();
      }
    },
    [categories],
  );

  function handleTabKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % categories.length;
    else if (event.key === "ArrowLeft")
      nextIndex = (index - 1 + categories.length) % categories.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = categories.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    const slug = categories[nextIndex]?.slug;
    if (slug) selectCategory(slug, true);
  }

  if (categories.length === 0) {
    return (
      <Panel padding="md">
        <p className="flex items-center gap-2 text-sm text-text-secondary">
          <Layers aria-hidden="true" className="size-4 text-accent-text" />
          The stack is being documented — skill categories will appear here once published.
        </p>
      </Panel>
    );
  }

  return (
    <div className="rounded-md border border-border bg-surface-1">
      <noscript>
        <style>{`[data-stack-panel]{display:block !important}`}</style>
      </noscript>

      <div
        role="tablist"
        aria-label="Skill categories"
        className="-mx-px flex [scrollbar-width:none] gap-1 overflow-x-auto border-b border-border px-3 pt-3 [&::-webkit-scrollbar]:hidden"
      >
        {categories.map((category, index) => {
          const active = category.slug === activeSlug;
          const count = skillsByCategory.get(category.slug)?.length ?? 0;
          return (
            <button
              key={category.slug}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${category.slug}`}
              aria-selected={active}
              aria-controls={`${baseId}-panel-${category.slug}`}
              tabIndex={active ? 0 : -1}
              onClick={() => selectCategory(category.slug)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={cn(
                "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-t-sm px-4 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.1em] uppercase transition-colors",
                active ? "bg-surface-2 text-accent-text" : "text-text-muted hover:text-text",
              )}
            >
              {category.name}
              <span
                className={cn("text-[0.625rem]", active ? "text-accent-text" : "text-text-faint")}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {categories.map((category) => {
        const active = category.slug === activeSlug;
        const group = skillsByCategory.get(category.slug) ?? [];
        return (
          <section
            key={category.slug}
            role="tabpanel"
            data-stack-panel
            id={`${baseId}-panel-${category.slug}`}
            aria-labelledby={`${baseId}-tab-${category.slug}`}
            hidden={!active}
            className="p-4 md:p-5"
          >
            {category.description ? (
              <p className="mb-4 max-w-[62ch] text-sm leading-relaxed text-text-secondary">
                {category.description}
              </p>
            ) : null}

            {group.length === 0 ? (
              <p className="rounded-sm border border-dashed border-border-strong px-4 py-6 text-center text-sm text-text-muted">
                Being documented — skills in this category are being written up.
              </p>
            ) : (
              <div className="grid min-w-0 gap-4 lg:grid-cols-12">
                <ul
                  className="flex min-w-0 flex-wrap gap-2 lg:col-span-5 lg:flex-col lg:flex-nowrap"
                  aria-label={`${category.name} skills`}
                >
                  {group.map((skill) => {
                    const selected = selectedSkill?.id === skill.id && active;
                    return (
                      <li key={skill.id} className="min-w-0">
                        <button
                          type="button"
                          onClick={() => setSelectedSkillId(skill.id)}
                          aria-pressed={selected}
                          className={cn(
                            "inline-flex min-h-11 w-full items-center justify-between gap-3 rounded-sm border px-3.5 text-left text-sm font-medium transition-colors",
                            selected
                              ? "border-accent-line bg-accent-soft text-accent-text"
                              : "border-border bg-surface-2 text-text-secondary hover:border-border-strong hover:text-text",
                          )}
                        >
                          <span className="truncate">{skill.name}</span>
                          {skill.isCore ? (
                            <Badge variant="accent" className="shrink-0">
                              Core
                            </Badge>
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>

                {active && selectedSkill ? (
                  <div className="min-w-0 lg:col-span-7" aria-live="polite">
                    <Panel padding="md" className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-sans text-xl leading-snug font-semibold tracking-[-0.01em] text-text">
                          {selectedSkill.name}
                        </h3>
                        {selectedSkill.isCore ? <Badge variant="accent">Core skill</Badge> : null}
                      </div>
                      <p className="mt-3 max-w-[62ch] text-sm leading-relaxed text-text-secondary">
                        {selectedSkill.description}
                      </p>
                      {selectedSkill.usageNote ? (
                        <div className="mt-4 border-l-2 border-accent pl-4">
                          <p className="font-mono text-[0.625rem] leading-none tracking-[0.1em] text-accent-text uppercase">
                            Where it shows up
                          </p>
                          <p className="mt-2 max-w-[58ch] text-sm leading-relaxed text-text-secondary">
                            {selectedSkill.usageNote}
                          </p>
                        </div>
                      ) : null}
                    </Panel>
                  </div>
                ) : null}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
