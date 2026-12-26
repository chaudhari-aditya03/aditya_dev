import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface FieldControlApi {
  id: string;
  describedBy?: string;
  invalid: boolean;
  /** Spread onto Input/Textarea/Select to wire the label, hint, and error. */
  controlProps: {
    id: string;
    "aria-describedby"?: string;
    "aria-invalid"?: true;
  };
}

export interface FieldProps {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  optional?: boolean;
  className?: string;
  children: (control: FieldControlApi) => ReactNode;
}

/**
 * Accessible label + hint + error wrapper. The render-prop API hands the
 * control its `id`, `aria-describedby`, and `aria-invalid` values (via
 * `controlProps`) so every form in the app wires them the same way.
 */
export function Field({
  id,
  label,
  hint,
  error,
  required = false,
  optional = false,
  className,
  children,
}: FieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  const invalid = Boolean(error);

  const controlProps: FieldControlApi["controlProps"] = {
    id,
    ...(describedBy ? { "aria-describedby": describedBy } : {}),
    ...(invalid ? { "aria-invalid": true } : {}),
  };

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label
          htmlFor={id}
          className="font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-text-secondary uppercase"
        >
          {label}
          {required && (
            <span aria-hidden="true" className="ml-1 text-accent-text">
              *
            </span>
          )}
        </label>
        {optional && (
          <span className="font-mono text-[0.6875rem] leading-none tracking-[0.06em] text-text-muted uppercase">
            Optional
          </span>
        )}
      </div>

      {children({ id, describedBy, invalid, controlProps })}

      {hint && !error && (
        <p id={hintId} className="text-[0.8125rem] leading-snug text-text-muted">
          {hint}
        </p>
      )}

      {error && (
        <p
          id={errorId}
          role="alert"
          className="flex items-start gap-1.5 text-[0.8125rem] leading-snug text-danger"
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
