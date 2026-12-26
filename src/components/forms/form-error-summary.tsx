import { AlertTriangle } from "lucide-react";
import type { FieldErrors } from "react-hook-form";

export interface FormErrorSummaryProps {
  errors: FieldErrors;
  /** Server/form-level message (e.g. rate-limit notice). */
  formError: string | null;
  onFocusField: (field: string) => void;
}

/** `projectDescription` → `Project description` for summary lines. */
function humanizeField(field: string): string {
  const spaced = field
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** Accessible error summary rendered after a failed submit (`role="alert"`). */
export function FormErrorSummary({ errors, formError, onFocusField }: FormErrorSummaryProps) {
  const entries = Object.entries(errors).filter(([, error]) => error?.message);
  if (entries.length === 0 && !formError) return null;

  return (
    <div
      role="alert"
      tabIndex={-1}
      className="rounded-sm border border-danger/50 bg-danger/10 px-4 py-3.5"
    >
      <p className="flex items-center gap-2 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.1em] text-danger uppercase">
        <AlertTriangle aria-hidden="true" className="size-3.5" />
        {formError ?? "Please fix the highlighted fields"}
      </p>
      {entries.length > 0 ? (
        <ul className="mt-2.5 space-y-1.5">
          {entries.map(([field, error]) => (
            <li key={field} className="text-sm text-text-secondary">
              <button
                type="button"
                onClick={() => onFocusField(field)}
                className="rounded-xs underline decoration-danger/60 underline-offset-4 transition-colors hover:text-text"
              >
                <span className="font-medium text-text">{humanizeField(field)}:</span>{" "}
                {String(error?.message)}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** Inline per-field error text tied to the input via `aria-describedby`. */
export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-xs leading-relaxed text-danger">
      {message}
    </p>
  );
}
