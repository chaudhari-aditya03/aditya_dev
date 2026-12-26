/** `projectDescription` → `Project description` (shared by form summaries). */
export function humanizeFieldLabel(field: string): string {
  const spaced = field
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\.\d+$/, "")
    .trim()
    .toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1) || "Form";
}

/** First error message for a field key (or dotted prefix) from action fieldErrors. */
export function adminFieldError(
  fieldErrors: Record<string, string[]> | undefined,
  field: string,
): string | undefined {
  if (!fieldErrors) return undefined;
  const direct = fieldErrors[field]?.[0];
  if (direct) return direct;
  for (const [key, messages] of Object.entries(fieldErrors)) {
    if (key.startsWith(`${field}.`) && messages[0]) return messages[0];
  }
  return undefined;
}
