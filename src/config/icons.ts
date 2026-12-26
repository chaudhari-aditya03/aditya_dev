/**
 * Allowed `iconKey` values for categories, skills, social links, and focus areas.
 * The map stays server-validated; UI icon components resolve the same keys in later milestones.
 */
export const ALLOWED_ICON_KEYS = [
  "activity",
  "award",
  "book-open",
  "boxes",
  "brain",
  "briefcase",
  "check-circle",
  "cloud",
  "code",
  "container",
  "cpu",
  "database",
  "file-text",
  "git-branch",
  "globe",
  "graduation-cap",
  "layers",
  "layout",
  "link",
  "mail",
  "message-square",
  "palette",
  "pen-tool",
  "rocket",
  "search",
  "server",
  "settings",
  "shield",
  "smartphone",
  "sparkles",
  "terminal",
  "users",
  "workflow",
  "wrench",
  "zap",
] as const;

export type IconKey = (typeof ALLOWED_ICON_KEYS)[number];

const allowedIconKeySet: ReadonlySet<string> = new Set(ALLOWED_ICON_KEYS);

export function isAllowedIconKey(value: string): value is IconKey {
  return allowedIconKeySet.has(value);
}
