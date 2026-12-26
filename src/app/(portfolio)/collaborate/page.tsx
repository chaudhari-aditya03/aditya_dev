import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, ClipboardList, MessagesSquare, SearchCheck } from "lucide-react";
import { OPPORTUNITY_PROGRESS_LABELS } from "@/config/labels";
import { OPPORTUNITY_PROGRESS } from "@/config/content";
import { cn } from "@/lib/utils";
import { getVisibleCategories } from "@/features/taxonomy/taxonomy.queries";
import { getPublishedOpportunities } from "@/features/collaboration/collaboration.queries";
import { opportunityFilterSchema } from "@/features/collaboration/collaboration.schema";
import { SectionHeading } from "@/components/shared/section-heading";
import { OpportunityCard } from "@/components/collaboration/opportunity-card";
import { CollaborationForm } from "@/components/collaboration/collaboration-form";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EditorialPanel, Panel } from "@/components/ui/panel";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Collaborate — Start a project conversation",
  description:
    "Collaboration opportunities and a short request form. Student projects, open source, hackathons, and technical discussions by Aditya Bapusaheb Chaudhari.",
  path: "/collaborate",
});

// Progress filtering + type preselect come from the URL at request time.
export const instant = false;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const NEXT_STEPS = [
  {
    icon: ClipboardList,
    title: "You set the scene",
    body: "Two minutes in the form: who you are, what you are building, and what kind of collaboration you have in mind. Links help.",
  },
  {
    icon: SearchCheck,
    title: "It lands on the desk",
    body: "Your request is stored with a reference code. Honest, specific requests get honest, specific replies — usually within a few days.",
  },
  {
    icon: MessagesSquare,
    title: "We talk it through",
    body: "A short conversation about scope, skills, and whether it is a good fit. No pressure, no automated follow-ups.",
  },
] as const;

export default async function CollaboratePage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const parsed = opportunityFilterSchema.parse(raw);
  const progress = OPPORTUNITY_PROGRESS.includes(
    parsed.progress as (typeof OPPORTUNITY_PROGRESS)[number],
  )
    ? parsed.progress
    : "all";
  const typeParam = raw.type;
  const typeSlug = (Array.isArray(typeParam) ? typeParam[0] : typeParam) ?? null;

  const [categories, opportunities] = await Promise.all([
    getVisibleCategories("collaboration"),
    getPublishedOpportunities({ progress }),
  ]);

  const types = categories.map((category) => ({
    slug: category.slug,
    name: category.name,
    description: category.description,
  }));
  const defaultType = typeSlug && types.some((type) => type.slug === typeSlug) ? typeSlug : null;

  const progressLinks = [
    { value: "all", label: "All opportunities" },
    ...OPPORTUNITY_PROGRESS.map((value) => ({
      value,
      label: OPPORTUNITY_PROGRESS_LABELS[value],
    })),
  ];

  return (
    <main id="main-content" tabIndex={-1} className="flex-1">
      <section className="container-page section-pad-dense pb-10 md:pb-14">
        <SectionHeading
          as="h1"
          index="07"
          label="Collaborate"
          title="Let's build something *useful*."
          description="Student projects, open-source notes, hackathon teams, and honest technical discussions. Pick a format below or write in free-form — sample invitations are labelled as samples."
        />
      </section>

      <section aria-labelledby="opportunities-title" className="container-page pb-16 md:pb-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
              <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
              Open invitations
            </p>
            <h2
              id="opportunities-title"
              className="type-display-sans-2 mt-3 text-balance text-text"
            >
              Pick a format,{" "}
              <em className="font-display font-normal text-accent-text italic">start there</em>.
            </h2>
          </div>

          <div
            role="group"
            aria-label="Filter opportunities by progress"
            className="flex flex-wrap gap-2"
          >
            {progressLinks.map((entry) => {
              const active = progress === entry.value;
              return (
                <Link
                  key={entry.value}
                  href={
                    entry.value === "all" ? "/collaborate" : `/collaborate?progress=${entry.value}`
                  }
                  aria-current={active ? "true" : undefined}
                  scroll={false}
                  className={cn(
                    "inline-flex min-h-11 items-center rounded-pill border px-4 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.08em] uppercase transition-colors duration-[var(--dur-fast)]",
                    active
                      ? "border-accent-line bg-accent-soft text-accent-text"
                      : "border-border bg-surface-1 text-text-secondary hover:border-border-strong hover:text-text",
                  )}
                >
                  {entry.label}
                </Link>
              );
            })}
          </div>
        </div>

        {opportunities.items.length > 0 ? (
          <div className="mt-8 grid min-w-0 gap-5 lg:grid-cols-2">
            {opportunities.items.map((opportunity) => (
              <OpportunityCard
                key={opportunity.id}
                opportunity={opportunity}
                categories={categories}
              />
            ))}
          </div>
        ) : (
          <Panel padding="md" className="mt-8">
            <p className="text-sm leading-relaxed text-text-secondary">
              No opportunities are in this state right now. The form below still works — describe
              what you have in mind and it will be read properly.
            </p>
          </Panel>
        )}
      </section>

      <section aria-labelledby="types-title" className="hairline-top">
        <div className="container-page section-pad-dense pb-12 md:pb-16">
          <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
            <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
            Collaboration types
          </p>
          <h2 id="types-title" className="type-display-sans-2 mt-3 text-balance text-text">
            Or come with{" "}
            <em className="font-display font-normal text-accent-text italic">your own idea</em>.
          </h2>

          {types.length > 0 ? (
            <div className="mt-8 grid min-w-0 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {types.map((type) => (
                <Panel key={type.slug} padding="md" className="min-w-0">
                  <h3 className="font-sans text-lg leading-snug font-semibold tracking-[-0.01em] text-text">
                    {type.name}
                  </h3>
                  {type.description ? (
                    <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                      {type.description}
                    </p>
                  ) : null}
                  <Link
                    href={`/collaborate?type=${type.slug}#collaboration-form`}
                    className={buttonStyles({ variant: "signal", size: "md", className: "mt-4" })}
                  >
                    Request this format
                    <ArrowUpRight aria-hidden="true" className="size-4" />
                  </Link>
                </Panel>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <section
        id="collaboration-form"
        aria-labelledby="request-title"
        className="hairline-top scroll-mt-28"
      >
        <div className="container-page section-pad-dense">
          <div className="grid min-w-0 gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="min-w-0 lg:col-span-7">
              <p className="flex items-center gap-3 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.16em] text-text-muted uppercase">
                <span aria-hidden="true" className="h-px w-6 shrink-0 bg-accent" />
                The request form
              </p>
              <h2 id="request-title" className="type-display-sans-2 mt-3 text-balance text-text">
                Tell me what you are{" "}
                <em className="font-display font-normal text-accent-text italic">building</em>.
              </h2>
              <div className="mt-8">
                <CollaborationForm types={types} defaultType={defaultType} />
              </div>
            </div>

            <aside className="min-w-0 lg:col-span-5" aria-label="What happens next">
              <div className="space-y-5 lg:sticky lg:top-28">
                <EditorialPanel signal padding="md" className="min-w-0">
                  <Badge variant="accent" className="mb-4">
                    What happens next
                  </Badge>
                  <ol className="space-y-5">
                    {NEXT_STEPS.map((step, index) => (
                      <li key={step.title} className="flex gap-4">
                        <span
                          aria-hidden="true"
                          className="flex size-9 shrink-0 items-center justify-center rounded-sm border border-accent-line bg-accent-soft text-accent-text"
                        >
                          <step.icon className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="font-sans text-base leading-snug font-semibold text-text">
                            {index + 1}. {step.title}
                          </h3>
                          <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                            {step.body}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </EditorialPanel>

                <Panel padding="md" className="min-w-0">
                  <h3 className="font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-text-muted uppercase">
                    Prefer a plain message?
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-text-secondary">
                    The{" "}
                    <Link
                      href="/contact"
                      className="text-accent-text underline decoration-accent-line underline-offset-4 hover:decoration-accent"
                    >
                      contact form
                    </Link>{" "}
                    works too — mention it is a collaboration idea and it will be read the same way.
                  </p>
                </Panel>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}
