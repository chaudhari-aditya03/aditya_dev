/**
 * Shared enum-like content constants.
 * Kept free of Mongoose imports so Zod schemas, client components, and models
 * can all reference the same vocabulary.
 */

export const CATEGORY_KINDS = [
  "project",
  "article",
  "learning",
  "skill",
  "experiment",
  "activity",
  "collaboration",
] as const;

export const AVAILABILITY_STATUSES = ["open", "limited", "closed"] as const;

export const PROJECT_STAGES = [
  "concept",
  "in-progress",
  "completed",
  "maintained",
  "paused",
] as const;
export const CONTENT_STATUSES = ["draft", "published", "archived"] as const;

export const ACTIVITY_STATUSES = ["draft", "published", "archived"] as const;
export const ACTIVITY_SOURCES = ["manual", "github", "seed"] as const;

export const ARTICLE_STATUSES = ["draft", "published", "archived"] as const;

export const LEARNING_KINDS = [
  "roadmap",
  "tutorial",
  "note",
  "resource",
  "tool",
  "project-idea",
  "interview",
] as const;
export const LEARNING_DIFFICULTIES = ["beginner", "intermediate", "advanced"] as const;
export const LEARNING_STATUSES = ["draft", "published", "archived"] as const;

export const EXPERIMENT_STATUSES = ["draft", "published", "archived"] as const;

export const OPPORTUNITY_PROGRESS = ["open", "in-progress", "completed"] as const;
export const OPPORTUNITY_STATUSES = ["draft", "published", "archived"] as const;

export const REQUEST_STATUSES = [
  "new",
  "reviewing",
  "accepted",
  "declined",
  "archived",
  "spam",
] as const;

export const CONTACT_STATUSES = ["new", "read", "replied", "archived", "spam"] as const;

export const MEDIA_SOURCE_MIMES = ["image/jpeg", "image/png", "image/webp"] as const;

export const SOCIAL_PLATFORMS = [
  "github",
  "linkedin",
  "x",
  "youtube",
  "instagram",
  "mastodon",
  "website",
  "other",
] as const;

export const AUDIT_ACTIONS = [
  "login",
  "login_failed",
  "logout",
  "create",
  "update",
  "delete",
  "publish",
  "unpublish",
  "upload",
  "password_change",
  "revoke_sessions",
  "seed",
] as const;

export const AUDIT_RESOURCES = [
  "project",
  "article",
  "learning",
  "experiment",
  "activity",
  "experience",
  "education",
  "skill",
  "profile",
  "settings",
  "taxonomy",
  "social_link",
  "opportunity",
  "request",
  "message",
  "media",
  "admin",
  "auth",
] as const;
