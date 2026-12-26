import type { Metadata } from "next";
import Link from "next/link";
import { FlaskConical, TerminalSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import { getPublicProfile } from "@/features/profile/profile.queries";
import { getPublishedProjects } from "@/features/projects/project.queries";
import { getPublicSkills } from "@/features/skills/skill.queries";
import { getPublicSocialLinks } from "@/features/social-links/social-link.queries";
import { getPublishedExperiments } from "@/features/experiments/experiment.queries";
import { getVisibleCategories } from "@/features/taxonomy/taxonomy.queries";
import { buildTerminalSnapshot } from "@/features/home/terminal";
import { SectionHeading } from "@/components/shared/section-heading";
import { TerminalWindow } from "@/components/shared/terminal-window";
import { StackExplorer } from "@/components/lab/stack-explorer";
import { PlaygroundLazy } from "@/components/lab/playground-lazy";
import { ExperimentCard } from "@/components/lab/experiment-card";
import { EmptyState } from "@/components/ui/empty-state";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Developer Lab — Terminal, stack, playground, and experiments",
  description:
    "The developer lab: an interactive terminal, stack explorer, sandboxed HTML/CSS/JS playground, and experiment demos by Aditya Bapusaheb Chaudhari.",
  path: "/lab",
});

// Tool selection comes from ?tool= at request time; no streamed segment, so
// terminal/stack/gallery content is complete in the initial HTML (no-JS safe).
export const instant = false;

const LAB_TOOLS = [
  { value: "terminal", label: "Terminal" },
  { value: "stack", label: "Stack Explorer" },
  { value: "playground", label: "Playground" },
  { value: "experiments", label: "Experiments" },
] as const;

type LabTool = (typeof LAB_TOOLS)[number]["value"];

function normalizeTool(raw: string | undefined): LabTool {
  return LAB_TOOLS.some((tool) => tool.value === raw) ? (raw as LabTool) : "terminal";
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function LabPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const toolParam = raw.tool;
  const tool = normalizeTool((Array.isArray(toolParam) ? toolParam[0] : toolParam) ?? undefined);

  const [profile, skills, skillCategories, socialLinks, featuredProjects, experimentCategories] =
    await Promise.all([
      getPublicProfile(),
      getPublicSkills(),
      getVisibleCategories("skill"),
      getPublicSocialLinks(),
      getPublishedProjects({ sort: "featured" }),
      getVisibleCategories("experiment"),
    ]);

  const experiments = tool === "experiments" ? await getPublishedExperiments({}) : null;

  const snapshot = buildTerminalSnapshot({
    profile: profile
      ? {
          fullName: profile.fullName,
          headline: profile.headline,
          role: profile.role,
          company: { name: profile.company.name },
          shortBio: profile.shortBio,
          publicEmail: profile.publicEmail,
        }
      : null,
    projects: featuredProjects.items.map((project) => ({
      title: project.title,
      slug: project.slug,
      isSample: project.isSample,
    })),
    skills: skills.map((skill) => ({
      name: skill.name,
      categorySlug: skill.categorySlug,
      isCore: skill.isCore,
    })),
    skillCategories: skillCategories.map((category) => ({
      slug: category.slug,
      name: category.name,
    })),
    contact: {
      publicEmail: profile?.publicEmail ?? null,
      socials: socialLinks.map((social) => ({ label: social.label, url: social.url })),
    },
  });

  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      <section className="container-page section-pad-dense pb-8 md:pb-12">
        <SectionHeading
          as="h1"
          index="04"
          label="Developer Lab"
          title="A workbench for *curious builds*."
          description="Four instruments, one bench: poke the terminal, tour the stack, run code in a sandbox with zero network access, and play with the experiments."
        />

        <nav aria-label="Lab tools" className="mt-8">
          <ul className="-mx-[clamp(20px,4vw,64px)] flex [scrollbar-width:none] items-center gap-2 overflow-x-auto px-[clamp(20px,4vw,64px)] pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
            {LAB_TOOLS.map((entry) => {
              const active = entry.value === tool;
              return (
                <li key={entry.value}>
                  <Link
                    href={entry.value === "terminal" ? "/lab" : `/lab?tool=${entry.value}`}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex min-h-11 shrink-0 items-center rounded-pill border px-4 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.08em] uppercase transition-colors duration-[var(--dur-fast)]",
                      active
                        ? "border-accent-line bg-accent-soft text-accent-text"
                        : "border-border bg-surface-1 text-text-secondary hover:border-border-strong hover:text-text",
                    )}
                  >
                    {entry.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </section>

      <section
        aria-label={`${LAB_TOOLS.find((entry) => entry.value === tool)?.label} panel`}
        className="container-page pb-20 md:pb-28"
      >
        {tool === "terminal" ? (
          <div className="grid min-w-0 gap-8 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-8">
              <TerminalWindow snapshot={snapshot} variant="full" />
            </div>
            <div className="min-w-0 lg:col-span-4">
              <p className="font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
                Read-only by design
              </p>
              <h2 className="type-display-sans-2 mt-3 text-balance text-text">
                Nothing here can touch the server.
              </h2>
              <p className="mt-4 max-w-[46ch] text-sm leading-relaxed text-text-secondary">
                The terminal answers from a server-built snapshot of public profile data — name,
                stack, projects, and contact channels. It never sends your input anywhere, and
                unconfigured channels simply stay absent.
              </p>
              <ul className="mt-5 space-y-2 font-mono text-[0.6875rem] leading-relaxed tracking-[0.06em] text-text-muted uppercase">
                <li>Try: whoami · skills · projects · contact</li>
                <li>History: ↑ / ↓&nbsp;&nbsp;Clear: clear</li>
              </ul>
            </div>
          </div>
        ) : null}

        {tool === "stack" ? (
          <StackExplorer
            categories={skillCategories.map((category) => ({
              slug: category.slug,
              name: category.name,
              description: category.description,
            }))}
            skills={skills}
          />
        ) : null}

        {tool === "playground" ? <PlaygroundLazy /> : null}

        {tool === "experiments" ? (
          experiments && experiments.items.length > 0 ? (
            <div className="grid min-w-0 grid-cols-1 gap-5 md:grid-cols-12 md:gap-6">
              {experiments.items.map((experiment) => (
                <ExperimentCard
                  key={experiment.id}
                  experiment={experiment}
                  categories={experimentCategories}
                  className="md:col-span-6 xl:col-span-4"
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={FlaskConical}
              title="No experiments published yet"
              description="The bench is being set up. Published experiments — with live demos where they exist — will appear here."
              action={
                <Link
                  href="/lab?tool=playground"
                  className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-border-strong px-5 font-mono text-[0.6875rem] font-medium tracking-[0.08em] text-text uppercase transition-colors hover:border-accent-line hover:text-accent-text"
                >
                  <TerminalSquare aria-hidden="true" className="size-4" />
                  Open the playground
                </Link>
              }
              className="py-16"
            />
          )
        ) : null}

        <p className="mt-10 font-mono text-[0.625rem] leading-relaxed tracking-[0.08em] text-text-muted uppercase">
          Lab index · Sample entries are labelled and pending owner review.
        </p>
      </section>
    </main>
  );
}
