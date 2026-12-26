"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { contactMessageInputSchema } from "@/features/contact/contact.schema";
import { cn } from "@/lib/utils";
import { FieldError, FormErrorSummary } from "@/components/forms/form-error-summary";
import { TurnstileWidget } from "@/components/forms/turnstile-widget";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EditorialPanel } from "@/components/ui/panel";

const contactFormSchema = contactMessageInputSchema.extend({
  consent: z.literal(true, {
    message: "Please confirm you are happy for me to reply to this message.",
  }),
  website: z.string().optional(),
  formStartedAt: z.string().optional(),
});

type ContactFormValues = z.infer<typeof contactFormSchema>;
/** Wall-clock read for the anti-spam time trap (kept outside components). */
function nowMs(): number {
  return Date.now();
}

interface SubmissionResult {
  reference: string | null;
}

const inputClassName = "mt-2";
const labelClassName =
  "font-mono text-[0.625rem] leading-none font-medium tracking-[0.1em] text-text-muted uppercase";

/** Public contact form: RHF + Zod, honeypot + time trap, optional Turnstile. */
export function ContactForm() {
  const [submitted, setSubmitted] = useState<SubmissionResult | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const ids = {
    name: useId(),
    email: useId(),
    subject: useId(),
    message: useId(),
    consent: useId(),
  };

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { name: "", email: "", subject: "", message: "", consent: undefined },
  });

  useEffect(() => {
    setValue("formStartedAt", String(nowMs()));
  }, [setValue]);

  const handleToken = useCallback((token: string | null) => setTurnstileToken(token), []);

  async function onSubmit(values: ContactFormValues) {
    setFormError(null);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: values.name,
          email: values.email,
          subject: values.subject,
          message: values.message,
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
            const name = field.split(".")[0] as keyof ContactFormValues;
            if (name in values || ["name", "email", "subject", "message"].includes(name)) {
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
      reset({ name: "", email: "", subject: "", message: "", consent: undefined });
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
          Message received
        </p>
        <h2 className="type-display-sans-2 mt-4 text-balance text-text">
          Thanks — it is on the desk.
        </h2>
        <p className="mt-3 max-w-[52ch] text-sm leading-relaxed text-text-secondary">
          Your message was stored
          {submitted.reference ? (
            <>
              {" "}
              under reference <strong className="text-text">{submitted.reference}</strong>
            </>
          ) : (
            ""
          )}
          . Keep that reference for any follow-up. Replies go to the email address you provided.
        </p>
        <Button
          type="button"
          variant="secondary"
          size="md"
          className="mt-6"
          onClick={() => setSubmitted(null)}
        >
          Send another message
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
      {/* Honeypot + time trap (invisible to people) */}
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
        onFocusField={(field) => setFocus(field as keyof ContactFormValues)}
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
            className={inputClassName}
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
            className={inputClassName}
            {...register("email")}
          />
          <FieldError id={`${ids.email}-error`} message={errors.email?.message} />
        </div>
      </div>

      <div>
        <label htmlFor={ids.subject} className={labelClassName}>
          Subject
        </label>
        <Input
          id={ids.subject}
          placeholder="What is this about?"
          aria-invalid={Boolean(errors.subject)}
          aria-describedby={errors.subject ? `${ids.subject}-error` : undefined}
          className={inputClassName}
          {...register("subject")}
        />
        <FieldError id={`${ids.subject}-error`} message={errors.subject?.message} />
      </div>

      <div>
        <label htmlFor={ids.message} className={labelClassName}>
          Message
        </label>
        <textarea
          id={ids.message}
          rows={7}
          placeholder="Write your message (at least a couple of sentences)…"
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? `${ids.message}-error` : undefined}
          className={cn(
            inputClassName,
            "w-full resize-y rounded-sm border border-border-strong bg-surface-1 px-3.5 py-3 text-[0.9375rem] leading-relaxed text-text transition-colors placeholder:text-text-faint",
            "hover:border-text-faint/80 focus:border-accent-line focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-line/70",
            errors.message && "border-danger aria-invalid:border-danger",
          )}
          {...register("message")}
        />
        <FieldError id={`${ids.message}-error`} message={errors.message?.message} />
      </div>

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
          <span>I am happy for Aditya to use this email address to reply to my message.</span>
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
          {isSubmitting ? "Sending…" : "Send message"}
        </Button>
        <p className="mt-3 text-xs leading-relaxed text-text-muted">
          Stored securely on this site with a delivery reference. No marketing lists, no tracking
          pixels — just a reply.
        </p>
      </div>
    </form>
  );
}
