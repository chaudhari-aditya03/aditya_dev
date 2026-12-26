"use client";

import { useId, useState, type ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { MarkdownRenderer } from "@/components/markdown/markdown-renderer";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export interface AdminFieldProps {
  label: string;
  name: string;
  defaultValue?: string | number | null;
  hint?: string;
  required?: boolean;
  error?: string;
  type?: string;
  placeholder?: string;
  maxLength?: number;
  className?: string;
}

export function TextField({
  label,
  name,
  defaultValue,
  hint,
  required,
  error,
  type = "text",
  placeholder,
  maxLength,
  className,
}: AdminFieldProps) {
  const id = useId();
  return (
    <Field
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={className}
    >
      {({ controlProps }) => (
        <Input
          {...controlProps}
          name={name}
          type={type}
          defaultValue={defaultValue ?? ""}
          placeholder={placeholder}
          required={required}
          maxLength={maxLength}
          autoComplete="off"
        />
      )}
    </Field>
  );
}

export interface TextareaFieldProps extends AdminFieldProps {
  rows?: number;
  markdown?: boolean;
}

/** Textarea field; `markdown` adds a live rendered preview toggle. */
export function TextareaField({
  label,
  name,
  defaultValue,
  hint,
  required,
  error,
  rows = 4,
  placeholder,
  maxLength,
  className,
  markdown = false,
}: TextareaFieldProps) {
  const id = useId();
  const [value, setValue] = useState(String(defaultValue ?? ""));
  const [preview, setPreview] = useState(false);

  return (
    <Field
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={className}
    >
      {({ controlProps }) => (
        <div>
          <Textarea
            {...controlProps}
            name={name}
            rows={rows}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder={placeholder}
            required={required}
            maxLength={maxLength}
            className="font-mono text-sm"
          />
          {markdown ? (
            <div className="mt-2">
              <Button
                type="button"
                variant="signal"
                size="sm"
                aria-pressed={preview}
                onClick={() => setPreview((current) => !current)}
              >
                {preview ? "Edit markdown" : "Preview markdown"}
              </Button>
              {preview ? (
                <div className="mt-3 rounded-sm border border-border bg-surface-1 px-4 py-3">
                  <MarkdownRenderer content={value || "_Nothing to preview yet._"} />
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </Field>
  );
}

export interface SelectFieldProps extends AdminFieldProps {
  options: Array<{ value: string; label: string }>;
}

export function SelectField({
  label,
  name,
  defaultValue,
  hint,
  required,
  error,
  options,
  className,
}: SelectFieldProps) {
  const id = useId();
  return (
    <Field
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={className}
    >
      {({ controlProps }) => (
        <Select
          {...controlProps}
          name={name}
          defaultValue={defaultValue ?? options[0]?.value}
          required={required}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}

export interface CheckboxFieldProps {
  label: string;
  name: string;
  defaultChecked?: boolean;
  hint?: string;
  error?: string;
  className?: string;
}

export function CheckboxField({
  label,
  name,
  defaultChecked,
  hint,
  error,
  className,
}: CheckboxFieldProps) {
  const id = useId();
  return (
    <div className={className}>
      <label
        htmlFor={id}
        className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-relaxed text-text-secondary"
      >
        <input
          id={id}
          type="checkbox"
          name={name}
          defaultChecked={defaultChecked}
          aria-invalid={error ? true : undefined}
          className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]"
        />
        <span>{label}</span>
      </label>
      {hint && !error ? <p className="mt-1 pl-7 text-xs text-text-muted">{hint}</p> : null}
      {error ? (
        <p role="alert" className="mt-1 pl-7 text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** One-item-per-line textarea for string lists (tags, skills, steps…). */
export function StringListField({
  label,
  name,
  defaultValue,
  hint,
  error,
  rows = 3,
  className,
}: {
  label: string;
  name: string;
  defaultValue?: string[];
  hint?: string;
  error?: string;
  rows?: number;
  className?: string;
}) {
  const id = useId();
  return (
    <Field
      id={id}
      label={label}
      hint={hint ?? "One item per line."}
      error={error}
      className={className}
    >
      {({ controlProps }) => (
        <Textarea
          {...controlProps}
          name={name}
          rows={rows}
          defaultValue={(defaultValue ?? []).join("\n")}
          className="font-mono text-sm"
        />
      )}
    </Field>
  );
}

export interface RepeatableFieldDef {
  key: string;
  label: string;
  textarea?: boolean;
  placeholder?: string;
}

/**
 * Repeatable object rows serialized as JSON into a hidden input.
 * The matching server action `JSON.parse`s the hidden field.
 */
export function RepeatableFields<T extends object>({
  label,
  name,
  fields,
  initial,
  error,
  className,
}: {
  label: string;
  name: string;
  fields: RepeatableFieldDef[];
  initial?: T[];
  error?: string;
  className?: string;
}) {
  const headingId = useId();
  const [rows, setRows] = useState<T[]>(() =>
    initial && initial.length > 0
      ? initial
      : [Object.fromEntries(fields.map((field) => [field.key, ""])) as T],
  );

  function updateRow(index: number, key: string, value: string) {
    setRows((current) =>
      current.map((row, i) => (i === index ? ({ ...row, [key]: value } as T) : row)),
    );
  }

  function rowValue(row: T, key: string): string {
    const value = (row as Record<string, unknown>)[key];
    return typeof value === "string" ? value : "";
  }

  return (
    <fieldset className={className}>
      <legend
        id={headingId}
        className="font-mono text-[0.625rem] leading-none font-medium tracking-[0.1em] text-text-muted uppercase"
      >
        {label}
      </legend>
      <input type="hidden" name={name} value={JSON.stringify(rows)} readOnly />
      <div className="mt-3 space-y-3">
        {rows.map((row, index) => (
          <div key={index} className="rounded-sm border border-border bg-surface-2 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[0.625rem] tracking-[0.1em] text-text-muted uppercase">
                #{index + 1}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`Remove ${label.toLowerCase()} row ${index + 1}`}
                onClick={() => setRows((current) => current.filter((_, i) => i !== index))}
              >
                <Trash2 aria-hidden="true" className="size-3.5" />
                Remove
              </Button>
            </div>
            <div className="grid gap-3">
              {fields.map((field) => {
                const inputId = `${headingId}-${index}-${field.key}`;
                return (
                  <div key={field.key}>
                    <label htmlFor={inputId} className="sr-only">
                      {label} {index + 1} {field.label}
                    </label>
                    {field.textarea ? (
                      <Textarea
                        id={inputId}
                        rows={3}
                        value={rowValue(row, field.key)}
                        onChange={(event) => updateRow(index, field.key, event.target.value)}
                        placeholder={field.placeholder ?? field.label}
                        aria-label={`${field.label} for row ${index + 1}`}
                      />
                    ) : (
                      <Input
                        id={inputId}
                        value={rowValue(row, field.key)}
                        onChange={(event) => updateRow(index, field.key, event.target.value)}
                        placeholder={field.placeholder ?? field.label}
                        aria-label={`${field.label} for row ${index + 1}`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <Button
        type="button"
        variant="signal"
        size="sm"
        className="mt-3"
        onClick={() =>
          setRows((current) => [
            ...current,
            Object.fromEntries(fields.map((field) => [field.key, ""])) as T,
          ])
        }
      >
        <Plus aria-hidden="true" className="size-3.5" />
        Add row
      </Button>
      {error ? (
        <p role="alert" className="mt-2 text-xs text-danger">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

export interface ImageFieldValue {
  url: string;
  alt: string;
  isPlaceholder: boolean;
}

/** URL + alt + placeholder image reference editor (names: `${name}_url` etc). */
export function ImageField({
  label,
  name,
  defaultValue,
  error,
  className,
}: {
  label: string;
  name: string;
  defaultValue?: { url: string; alt: string; isPlaceholder?: boolean } | null;
  error?: string;
  className?: string;
}) {
  return (
    <fieldset className={cn("min-w-0", className)}>
      <legend className="font-mono text-[0.625rem] leading-none font-medium tracking-[0.1em] text-text-muted uppercase">
        {label}
      </legend>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <TextField
          label="Image URL"
          name={`${name}_url`}
          defaultValue={defaultValue?.url ?? ""}
          placeholder="/images/… or /api/media/…"
        />
        <TextField
          label="Alt text"
          name={`${name}_alt`}
          defaultValue={defaultValue?.alt ?? ""}
          placeholder="Describe the image"
        />
      </div>
      <CheckboxField
        label="This is a placeholder mockup (labelled publicly)"
        name={`${name}_placeholder`}
        defaultChecked={defaultValue?.isPlaceholder === true}
        className="mt-3"
      />
      {error ? (
        <p role="alert" className="mt-2 text-xs text-danger">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

export interface SeoFieldValues {
  title?: string | null;
  description?: string | null;
  ogImageUrl?: string | null;
  noIndex?: boolean;
}

/** SEO overrides with character counters (title/description). */
export function SeoFields({
  defaultValue,
  className,
}: {
  defaultValue?: SeoFieldValues | null;
  className?: string;
}) {
  const [title, setTitle] = useState(defaultValue?.title ?? "");
  const [description, setDescription] = useState(defaultValue?.description ?? "");
  const titleId = useId();
  const descriptionId = useId();
  const ogId = useId();

  return (
    <fieldset className={cn("min-w-0 rounded-sm border border-border bg-surface-2 p-4", className)}>
      <legend className="px-1 font-mono text-[0.625rem] leading-none font-medium tracking-[0.1em] text-text-muted uppercase">
        SEO overrides (optional)
      </legend>
      <div className="grid gap-4">
        <Field
          id={titleId}
          label="SEO title"
          hint={`${title.length}/70 characters — falls back to the page title when empty.`}
        >
          {({ controlProps }) => (
            <Input
              {...controlProps}
              name="seo_title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={100}
              placeholder="Fallback: derived from the title"
            />
          )}
        </Field>
        <Field
          id={descriptionId}
          label="SEO description"
          hint={`${description.length}/160 characters recommended.`}
        >
          {({ controlProps }) => (
            <Textarea
              {...controlProps}
              name="seo_description"
              rows={2}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={320}
              placeholder="Fallback: derived from the summary/excerpt"
            />
          )}
        </Field>
        <Field id={ogId} label="OG image URL">
          {({ controlProps }) => (
            <Input
              {...controlProps}
              name="seo_ogImageUrl"
              defaultValue={defaultValue?.ogImageUrl ?? ""}
              placeholder="/images/og/… (generated when empty)"
            />
          )}
        </Field>
        <CheckboxField
          label="Noindex this page"
          name="seo_noIndex"
          defaultChecked={defaultValue?.noIndex === true}
        />
      </div>
    </fieldset>
  );
}

export function fieldErrorList(
  fieldErrors: Record<string, string[]> | undefined,
  field: string,
): string | undefined {
  return fieldErrors?.[field]?.[0];
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="font-mono text-[0.6875rem] leading-none font-medium tracking-[0.14em] text-text-muted uppercase">
      {children}
    </h2>
  );
}
