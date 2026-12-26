"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, Loader2, Plus, Send, Trash2 } from "lucide-react";
import { collaborationRequestInputSchema } from "@/features/collaboration/collaboration.schema";
import { isSafePublicUrl } from "@/lib/url";
import { cn } from "@/lib/utils";
import { FieldError, FormErrorSummary } from "@/components/forms/form-error-summary";
import { TurnstileWidget } from "@/components/forms/turnstile-widget";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { EditorialPanel } from "@/components/ui/panel";

const collaborationFormSchema = collaborationRequestInputSchema.omit({ links: true }).extend({
  consent: z.literal(true, {
    message: "Please confirm you are happy to be contacted about this request.",
  }),
  website: z.string().optional(),
  formStartedAt: z.string().optional(),
  links: z
    .array(
      z.object({
        value: z
          .string()
          .trim()
          .refine(
            (value) => value === "" || (isSafePublicUrl(value) && /^https:\/\//i.test(value)),
            "Enter an https:// link, or leave the field blank.",
          ),
      }),
    )
    .max(5),
});

type CollaborationFormValues = z.infer<typeof collaborationFormSchema>;
/** Wall-clock read for the anti-spam time trap (kept outside components). */
function nowMs(): number {
  return Date.now();
}

interface CollaborationTypeOption {
  slug: string;
  name: string;
  description?: string | null;
}

export interface CollaborationFormProps {
  /** Collaboration types (taxonomy categories) offered in the select. */
  types: CollaborationTypeOption[];
  /** Preselected type slug (from ?type= or an opportunity card CTA). */
  defaultType?: string | null;
}

const labelClassName =
  "font-mono text-[0.625rem] leading-none font-medium tracking-[0.1em] text-text-muted uppercase";

/**
 * Collaboration request form: RHF + Zod, honeypot + time trap, optional
 * Turnstile, repeatable links (max 5). Inputs are preserved on failure.
 */
export function CollaborationForm({ types, defaultType }: CollaborationFormProps) {
  const [submitted, setSubmitted] = useState<{ reference: string | null } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const ids = {
    name: useId(),
    email: useId(),
    role: useId(),
    type: useId(),
    description: useId(),
    consent: useId(),
  };

  const initialType =
    defaultType && types.some((type) => type.slug === defaultType)
      ? defaultType
      : (types[0]?.slug ?? "");

  const {
    register,
    handleSubmit,
    control,
    setError,
    setFocus,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CollaborationFormValues>({
    resolver: zodResolver(collaborationFormSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: {
      name: "",
      email: "",
      role: "",
      collaborationType: initialType,
      projectDescription: "",
      consent: undefined,
      links: [],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "links" });

  useEffect(() => {
    setValue("formStartedAt", String(nowMs()));
    if (defaultType && types.some((type) => type.slug === defaultType)) {
      setValue("collaborationType", defaultType);
    }
    // Only on mount / when the preselected type changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultType]);

  const handleToken = useCallback((token: string | null) => setTurnstileToken(token), []);

  async function onSubmit(values: CollaborationFormValues) {
    setFormError(null);
    const links = values.links.map((link) => link.value.trim()).filter(Boolean);
    try {
      const response = await fetch("/api/collaborations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: values.name,
          email: values.email,
          role: values.role,
          collaborationType: values.collaborationType,
          projectDescription: values.projectDescription,
          links,
          website: values.website ?? "",
          formStartedAt: values.formStartedAt ?? String(nowMs()),
          turnstileToken: turnstileToken ?? undefined,
        }),
      });
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        fieldErrors?: Record<string, string[]>;
        data?: { reference?: string | null };
      } | null;

      if (!response.ok || !payload?.ok) {
        if (payload?.fieldErrors) {
          for (const [field, messages] of Object.entries(payload.fieldErrors)) {
            const name = field.split(".")[0];
            if (
              [
                "name",
                "email",
                "role",
                "collaborationType",
                "projectDescription",
                "links",
              ].includes(name)
            ) {
              setError(name as never, { type: "server", message: messages[0] });
            }
          }
          setFormError(payload.error ?? "Please fix the highlighted fields.");
        } else {
          setFormError(payload?.error ?? "Something went wrong sending that. Please try again.");
        }
        return;
      }

      setSubmitted({ reference: payload.data?.reference ?? null });
      reset({
        name: "",
        email: "",
        role: "",
        collaborationType: initialType,
        projectDescription: "",
        consent: undefined,
        links: [],
      });
      setValue("formStartedAt", String(nowMs()));
      setTurnstileToken(null);
    } catch {
      setFormError("Network problem sending that. Your text is still here — please retry.");
    }
  }

  if (submitted) {
    return (
      <EditorialPanel signal className="min-w-0" role="status">
        <p className="flex items-center gap-2 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.12em] text-accent-text uppercase">
          <CheckCircle2 aria-hidden="true" className="size-4" />
          Request received
        </p>
        <h2 className="type-display-sans-2 mt-4 text-balance text-text">It is on the desk.</h2>
        <p className="mt-3 max-w-[52ch] text-sm leading-relaxed text-text-secondary">
          Your collaboration request was stored
          {submitted.reference ? (
            <>
              {" "}
              under reference <strong className="text-text">{submitted.reference}</strong>
            </>
          ) : (
            ""
          )}
          . Expect a reply at the email address you provided.
        </p>
        <Button
          type="button"
          variant="secondary"
          size="md"
          className="mt-6"
          onClick={() => setSubmitted(null)}
        >
          Send another request
        </Button>
      </EditorialPanel>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      aria-busy={isSubmitting}
      className="flex flex-col gap-5"
    >
      <div aria-hidden="true" className="sr-only">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" {...register("website")} />
        </label>
        <input type="hidden" {...register("formStartedAt")} />
      </div>

      <FormErrorSummary
        errors={errors}
        formError={formError}
        onFocusField={(field) => setFocus(field as keyof CollaborationFormValues)}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={ids.name} className={labelClassName}>
            Your name
          </label>
          <Input
            id={ids.name}
            autoComplete="name"
            placeholder="Full name"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? `${ids.name}-error` : undefined}
            className="mt-2"
            {...register("name")}
          />
          <FieldError id={`${ids.name}-error`} message={errors.name?.message} />
        </div>

        <div>
          <label htmlFor={ids.email} className={labelClassName}>
            Email address
          </label>
          <Input
            id={ids.email}
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? `${ids.email}-error` : undefined}
            className="mt-2"
            {...register("email")}
          />
          <FieldError id={`${ids.email}-error`} message={errors.email?.message} />
        </div>
      </div>

      <div>
        <label htmlFor={ids.role} className={labelClassName}>
          Your role
        </label>
        <Input
          id={ids.role}
          placeholder="e.g. Student developer, indie hacker, team lead"
          aria-invalid={Boolean(errors.role)}
          aria-describedby={errors.role ? `${ids.role}-error` : undefined}
          className="mt-2"
          {...register("role")}
        />
        <FieldError id={`${ids.role}-error`} message={errors.role?.message} />
      </div>

      <div>
        <label htmlFor={ids.type} className={labelClassName}>
          Collaboration type
        </label>
        <Select
          id={ids.type}
          aria-invalid={Boolean(errors.collaborationType)}
          aria-describedby={errors.collaborationType ? `${ids.type}-error` : undefined}
          wrapperClassName="mt-2"
          {...register("collaborationType")}
        >
          {types.map((type) => (
            <option key={type.slug} value={type.slug}>
              {type.name}
            </option>
          ))}
        </Select>
        <FieldError id={`${ids.type}-error`} message={errors.collaborationType?.message} />
      </div>

      <div>
        <label htmlFor={ids.description} className={labelClassName}>
          Project description
        </label>
        <textarea
          id={ids.description}
          rows={7}
          placeholder="What are you building, why does it matter, and what would collaboration look like? (a few sentences)"
          aria-invalid={Boolean(errors.projectDescription)}
          aria-describedby={errors.projectDescription ? `${ids.description}-error` : undefined}
          className={cn(
            "mt-2 w-full resize-y rounded-sm border border-border-strong bg-surface-1 px-3.5 py-3 text-[0.9375rem] leading-relaxed text-text transition-colors placeholder:text-text-faint",
            "hover:border-text-faint/80 focus:border-accent-line focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-line/70",
            errors.projectDescription && "border-danger aria-invalid:border-danger",
          )}
          {...register("projectDescription")}
        />
        <FieldError id={`${ids.description}-error`} message={errors.projectDescription?.message} />
      </div>

      <fieldset>
        <legend className={labelClassName}>Relevant links (optional, up to 5)</legend>
        <div className="mt-2 space-y-2">
          {fields.map((field, index) => {
            const linkError = errors.links?.[index]?.value?.message;
            const id = `${ids.description}-link-${index}`;
            return (
              <div key={field.id}>
                <div className="flex items-center gap-2">
                  <Input
                    id={id}
                    type="url"
                    inputMode="url"
                    placeholder="https://…"
                    aria-invalid={Boolean(linkError)}
                    aria-describedby={linkError ? `${id}-error` : undefined}
                    className="min-w-0 flex-1 font-mono text-sm"
                    {...register(`links.${index}.value`)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove link ${index + 1}`}
                    onClick={() => remove(index)}
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                  </Button>
                </div>
                <FieldError id={`${id}-error`} message={linkError} />
              </div>
            );
          })}
        </div>
        {fields.length < 5 ? (
          <Button
            type="button"
            variant="signal"
            size="sm"
            className="mt-3"
            onClick={() => append({ value: "" })}
          >
            <Plus aria-hidden="true" className="size-3.5" />
            Add a link
          </Button>
        ) : null}
      </fieldset>

      <TurnstileWidget onToken={handleToken} />

      <div>
        <label
          htmlFor={ids.consent}
          className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-relaxed text-text-secondary"
        >
          <input
            id={ids.consent}
            type="checkbox"
            className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]"
            aria-invalid={Boolean(errors.consent)}
            aria-describedby={errors.consent ? `${ids.consent}-error` : undefined}
            {...register("consent")}
          />
          <span>
            I am happy for Aditya to use this email address to reply about this collaboration.
          </span>
        </label>
        <FieldError id={`${ids.consent}-error`} message={errors.consent?.message} />
      </div>

      <div>
        <Button type="submit" size="lg" disabled={isSubmitting} aria-busy={isSubmitting}>
          {isSubmitting ? (
            <Loader2
              aria-hidden="true"
              className="size-4 animate-spin motion-reduce:animate-none"
            />
          ) : (
            <Send aria-hidden="true" className="size-4" />
          )}
          {isSubmitting ? "Sending…" : "Send collaboration request"}
        </Button>
        <p className="mt-3 text-xs leading-relaxed text-text-muted">
          Stored securely on this site with a delivery reference. Expect a human reply — no
          automated sequences.
        </p>
      </div>
    </form>
  );
}
