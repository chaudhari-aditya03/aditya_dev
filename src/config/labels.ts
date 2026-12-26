/**
 * Presentation labels for enum-like content values. Shared by server and
 * client components; never contains raw data or design tokens.
 */
import type { BadgeVariant } from "@/components/ui/badge";
import type { ProjectStage } from "@/features/projects/project.types";
import type { LearningDifficulty, LearningKind } from "@/features/learning/learning.types";
import type { OpportunityProgress } from "@/features/collaboration/collaboration.types";

export const PROJECT_STAGE_LABELS: Record<ProjectStage, string> = {
  concept: "Concept",
  "in-progress": "In progress",
  completed: "Completed",
  maintained: "Maintained",
  paused: "Paused",
};

export const PROJECT_STAGE_BADGES: Record<ProjectStage, BadgeVariant> = {
  concept: "outline",
  "in-progress": "accent",
  completed: "success",
  maintained: "data",
  paused: "neutral",
};

export const LEARNING_KIND_LABELS: Record<LearningKind, string> = {
  roadmap: "Roadmap",
  tutorial: "Tutorial",
  note: "Note",
  resource: "Resource",
  tool: "Tool",
  "project-idea": "Project idea",
  interview: "Interview",
};

export const LEARNING_KIND_BADGES: Record<LearningKind, BadgeVariant> = {
  roadmap: "accent",
  tutorial: "data",
  note: "outline",
  resource: "neutral",
  tool: "data",
  "project-idea": "outline",
  interview: "outline",
};

export const DIFFICULTY_LABELS: Record<LearningDifficulty, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export const OPPORTUNITY_PROGRESS_LABELS: Record<OpportunityProgress, string> = {
  open: "Open",
  "in-progress": "In progress",
  completed: "Completed",
};

export const OPPORTUNITY_PROGRESS_BADGES: Record<OpportunityProgress, BadgeVariant> = {
  open: "accent",
  "in-progress": "data",
  completed: "neutral",
};

/** Resolve a category name from a taxonomy list, falling back to a title-cased slug. */
export function categoryLabel(
  categories: ReadonlyArray<{ slug: string; name: string }>,
  slug: string,
): string {
  const match = categories.find((category) => category.slug === slug);
  if (match) return match.name;
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
