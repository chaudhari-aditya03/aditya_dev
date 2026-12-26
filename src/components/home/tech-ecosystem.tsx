import Link from "next/link";
import { ArrowUpRight, Layers } from "lucide-react";
import { cn } from "@/lib/utils";
import { humanizeSlug } from "@/lib/format";
import type { SkillDTO } from "@/features/skills/skill.service";
import type { CategoryDTO } from "@/features/taxonomy/taxonomy.service";
import { SectionHeading } from "@/components/shared/section-heading";
import { BentoCell, BentoGrid, type BentoSpan } from "@/components/shared/bento";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export interface TechEcosystemProps {
  skills: SkillDTO[];
  skillCategories: CategoryDTO[];
}

interface SkillGroup {
  slug: string;
  name: string;
  skills: SkillDTO[];
}

function spansFor(count: number): BentoSpan[] {
  if (count <= 0) return [];
  if (count === 1) return [12];
  if (count === 2) return [6, 6];
  if (count === 3) return [4, 4, 4];
  if (count === 4) return [6, 6, 6, 6];
  if (count === 5) return [5, 4, 3, 6, 6];
  const spans: BentoSpan[] = [5, 4, 3];
  for (let index = 3; index < count; index += 1) spans.push(4);
  return spans;
}

function groupSkills(skills: SkillDTO[], categories: CategoryDTO[]): SkillGroup[] {
  const groups: SkillGroup[] = [];
  const seen = new Set<string>();

  for (const category of categories) {
    const items = skills.filter((skill) => skill.categorySlug === category.slug);
    seen.add(category.slug);
    if (items.length > 0) {
      groups.push({ slug: category.slug, name: category.name, skills: items });
    }
  }

  for (const skill of skills) {
    if (seen.has(skill.categorySlug)) continue;
    const items = skills.filter((item) => item.categorySlug === skill.categorySlug);
    seen.add(skill.categorySlug);
    groups.push({
      slug: skill.categorySlug,
      name: humanizeSlug(skill.categorySlug),
      skills: items,
    });
  }

  return groups;
}

/**
 * `03 / TECH ECOSYSTEM` — framed category bento from real Skill records.
 * Core skills get a lime marker; no proficiency bars or scores exist in data.
 */
export function TechEcosystem({ skills, skillCategories }: TechEcosystemProps) {
  const groups = groupSkills(skills, skillCategories);
  const spans = spansFor(groups.length);

  return (
    <section
      id="stack"
      aria-labelledby="stack-title"
      className="container-page section-pad-quiet hairline-top"
    >
      <SectionHeading
        id="stack-title"
        index="03"
        label="Tech Ecosystem"
        title="The stack I *build with*."
        action={
          <Link
            href="/lab?tool=stack"
            className={buttonStyles({
              variant: "signal",
              className: "min-h-11 gap-1.5 text-sm",
            })}
          >
            Explore the stack
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        }
      />

      {groups.length > 0 ? (
        <BentoGrid className="mt-10">
          {groups.map((group, index) => {
            const span = spans[index] ?? 4;
            return (
              <BentoCell
                key={group.slug}
                span={span}
                index={String(index + 1).padStart(2, "0")}
                label={group.name}
                status={
                  <span className="font-mono text-[0.625rem] leading-none tracking-[0.08em] text-accent-cyan uppercase">
                    {group.skills.length} {group.skills.length === 1 ? "tool" : "tools"}
                  </span>
                }
              >
                <ul
                  aria-label={`${group.name} technologies`}
                  className="flex flex-wrap content-start gap-1.5"
                >
                  {group.skills.map((skill) => (
                    <li key={skill.id}>
                      <span
                        title={skill.description || undefined}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-xs border px-2.5 py-1.5 font-mono text-[0.6875rem] leading-none tracking-[0.02em] transition-colors duration-[var(--dur-fast)]",
                          skill.isCore
                            ? "border-accent-line bg-accent-soft text-text"
                            : "border-transparent bg-surface-2 text-text-secondary hover:border-border-strong hover:text-text",
                        )}
                      >
                        {skill.isCore ? (
                          <>
                            <span
                              aria-hidden="true"
                              className="size-1.5 shrink-0 rounded-full bg-accent"
                            />
                            <span className="sr-only">Core: </span>
                          </>
                        ) : null}
                        {skill.name}
                      </span>
                    </li>
                  ))}
                </ul>
              </BentoCell>
            );
          })}
        </BentoGrid>
      ) : (
        <EmptyState
          icon={Layers}
          title="The stack map is being assembled"
          description="Technologies appear here as soon as they are added to the workspace. In the meantime, the Lab holds the working notes."
          action={
            <Link href="/lab" className={buttonStyles({ variant: "secondary", size: "md" })}>
              Open the lab
            </Link>
          }
          className="mt-10"
        />
      )}
    </section>
  );
}
