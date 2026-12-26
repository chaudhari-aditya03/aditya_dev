import Link from "next/link";
import { ArrowUpRight, MessagesSquare } from "lucide-react";
import {
  categoryLabel,
  OPPORTUNITY_PROGRESS_BADGES,
  OPPORTUNITY_PROGRESS_LABELS,
} from "@/config/labels";
import type { CollaborationOpportunityDTO } from "@/features/collaboration/collaboration.types";
import { MarkdownRenderer } from "@/components/markdown/markdown-renderer";
import { Badge, TechTag } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";

export interface OpportunityCardProps {
  opportunity: CollaborationOpportunityDTO;
  categories: ReadonlyArray<{ slug: string; name: string }>;
}

/** Collaboration opportunity listing with a preselect-form CTA. */
export function OpportunityCard({ opportunity, categories }: OpportunityCardProps) {
  return (
    <Panel padding="md" className="min-w-0">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant={OPPORTUNITY_PROGRESS_BADGES[opportunity.progress]}>
          {OPPORTUNITY_PROGRESS_LABELS[opportunity.progress]}
        </Badge>
        <Badge variant="outline">{categoryLabel(categories, opportunity.categorySlug)}</Badge>
        {opportunity.isSample ? <Badge variant="sample">Sample</Badge> : null}
      </div>

      <h3 className="mt-4 font-sans text-xl leading-snug font-bold tracking-[-0.02em] text-text">
        {opportunity.title}
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-text-secondary">{opportunity.summary}</p>

      {opportunity.description.trim() ? (
        <div className="mt-4">
          <MarkdownRenderer content={opportunity.description} />
        </div>
      ) : null}

      {opportunity.skillsNeeded.length > 0 ? (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {opportunity.skillsNeeded.map((skill) => (
            <TechTag key={skill}>{skill}</TechTag>
          ))}
        </div>
      ) : null}

      <div className="mt-5">
        <Link
          href={`/collaborate?type=${opportunity.categorySlug}#collaboration-form`}
          className={buttonStyles({ variant: "secondary", size: "md" })}
        >
          <MessagesSquare aria-hidden="true" className="size-4" />
          Start a conversation
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </Panel>
  );
}
