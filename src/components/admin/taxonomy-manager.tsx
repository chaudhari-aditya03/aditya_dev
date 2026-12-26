"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Plus } from "lucide-react";
import { CATEGORY_KINDS } from "@/config/content";
import { ALLOWED_ICON_KEYS } from "@/config/icons";
import type { CategoryWithVisibilityDTO } from "@/features/taxonomy/taxonomy.service";
import type { TagUsageEntry } from "@/features/taxonomy/taxonomy.service";
import {
  deleteCategoryAction,
  deleteTagAction,
  renameTagAction,
  saveCategory,
} from "@/features/admin/site-actions";
import { AdminForm, StatusActions } from "@/components/admin/admin-form";
import { adminFieldError } from "@/components/admin/field-errors";
import {
  CheckboxField,
  SectionTitle,
  SelectField,
  TextareaField,
  TextField,
} from "@/components/admin/fields";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { cn } from "@/lib/utils";

export type TaxonomyKind = (typeof CATEGORY_KINDS)[number];

export interface TaxonomyManagerProps {
  selectedKind: TaxonomyKind;
  categories: CategoryWithVisibilityDTO[];
  editing: CategoryWithVisibilityDTO | null;
  tags: TagUsageEntry[];
}

function TagRenameForm({ tag }: { tag: string }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(renameTagAction, { ok: false });
  useEffect(() => {
    if (state.ok) router.refresh();
  }, [router, state.ok]);

  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="fromTag" value={tag} readOnly />
      <label htmlFor={`rename-${tag}`} className="sr-only">
        Rename tag {tag} to
      </label>
      <Input
        id={`rename-${tag}`}
        name="toTag"
        placeholder="new-tag"
        required
        className="h-9 w-36 font-mono text-xs"
      />
      <Button type="submit" variant="secondary" size="sm" disabled={pending}>
        Rename
      </Button>
      {state.error ? (
        <span role="alert" className="text-xs text-danger">
          {state.error}
        </span>
      ) : null}
    </form>
  );
}

/** Taxonomy manager: category CRUD per kind + tag rename/delete across collections. */
export function TaxonomyManager({ selectedKind, categories, editing, tags }: TaxonomyManagerProps) {
  return (
    <div className="flex flex-col gap-8">
      <div role="group" aria-label="Category kind" className="flex flex-wrap gap-2">
        {CATEGORY_KINDS.map((kind) => (
          <Link
            key={kind}
            href={`/admin/taxonomy?kind=${kind}`}
            aria-current={kind === selectedKind ? "true" : undefined}
            className={cn(
              "inline-flex min-h-10 items-center rounded-pill border px-4 font-mono text-[0.6875rem] leading-none font-medium tracking-[0.08em] uppercase transition-colors",
              kind === selectedKind
                ? "border-accent-line bg-accent-soft text-accent-text"
                : "border-border bg-surface-1 text-text-secondary hover:border-border-strong hover:text-text",
            )}
          >
            {kind}
          </Link>
        ))}
      </div>

      <Panel padding="md">
        <SectionTitle>{editing ? "Edit category" : `New ${selectedKind} category`}</SectionTitle>
        <div className="mt-5">
          <AdminForm
            action={saveCategory}
            successPath={`/admin/taxonomy?kind=${selectedKind}`}
            submitLabel={editing ? "Save category" : "Create category"}
          >
            {(fieldErrors) => (
              <div className="flex flex-col gap-5">
                <input type="hidden" name="id" value={editing?.id ?? ""} readOnly />
                <input type="hidden" name="kind" value={editing?.kind ?? selectedKind} readOnly />
                <div className="grid gap-5 md:grid-cols-3">
                  <TextField
                    label="Name"
                    name="name"
                    defaultValue={editing?.name}
                    required
                    error={adminFieldError(fieldErrors, "name")}
                  />
                  <TextField
                    label="Slug"
                    name="slug"
                    defaultValue={editing?.slug}
                    required
                    hint="Renaming cascades to all content using this category."
                    error={adminFieldError(fieldErrors, "slug")}
                  />
                  <TextField
                    label="Display order"
                    name="order"
                    type="number"
                    defaultValue={editing?.order ?? 0}
                  />
                </div>
                <TextareaField
                  label="Description (optional)"
                  name="description"
                  defaultValue={editing?.description}
                  rows={2}
                />
                <div className="grid gap-5 md:grid-cols-2">
                  <SelectField
                    label="Icon"
                    name="iconKey"
                    options={[
                      { value: "", label: "No icon" },
                      ...ALLOWED_ICON_KEYS.map((key) => ({ value: key, label: key })),
                    ]}
                    defaultValue={editing?.iconKey ?? ""}
                  />
                  <div className="self-end">
                    <CheckboxField
                      label="Visible publicly"
                      name="isVisible"
                      defaultChecked={editing?.isVisible !== false}
                    />
                  </div>
                </div>
                {editing ? (
                  <p className="text-xs text-text-muted">
                    Editing <strong className="text-text">{editing.name}</strong> ({editing.kind}/
                    {editing.slug}).{" "}
                    <Link
                      href={`/admin/taxonomy?kind=${selectedKind}`}
                      className="text-accent-text underline decoration-accent-line underline-offset-4"
                    >
                      Cancel edit
                    </Link>
                  </p>
                ) : null}
              </div>
            )}
          </AdminForm>
        </div>
      </Panel>

      <Panel padding="md">
        <SectionTitle>
          {selectedKind} categories ({categories.length})
        </SectionTitle>
        {categories.length === 0 ? (
          <p className="mt-4 text-sm text-text-secondary">
            No categories in this kind yet — create the first one above.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {categories.map((category) => (
              <li
                key={category.id}
                className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-text">
                    {category.name}
                    {category.isVisible ? null : <Badge variant="outline">Hidden</Badge>}
                  </p>
                  <p className="font-mono text-[0.625rem] tracking-[0.06em] text-text-muted">
                    {category.kind}/{category.slug}
                    {category.description ? ` · ${category.description}` : ""}
                  </p>
                </div>
                <Link
                  href={`/admin/taxonomy?kind=${selectedKind}&edit=${category.id}`}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-sm border border-border-strong px-3 font-mono text-[0.625rem] font-medium tracking-[0.08em] text-text-secondary uppercase transition-colors hover:border-accent-line hover:text-accent-text"
                >
                  <Pencil aria-hidden="true" className="size-3.5" />
                  Edit
                </Link>
                <StatusActions
                  id={category.id}
                  status="published"
                  itemLabel={`${category.name} (${category.kind}/${category.slug})`}
                  onDelete={deleteCategoryAction}
                />
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-text-muted">
          <Plus aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          Renaming a slug cascades to every referencing item. Deleting is blocked while any content
          (including archived) still uses the category.
        </p>
      </Panel>

      <Panel padding="md">
        <SectionTitle>
          Tags across projects, articles, learning & experiments ({tags.length})
        </SectionTitle>
        {tags.length === 0 ? (
          <p className="mt-4 text-sm text-text-secondary">No tags in use yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {tags.map((entry) => (
              <li
                key={entry.tag}
                className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-40 flex-1">
                  <p className="font-mono text-sm font-medium text-text">{entry.tag}</p>
                  <p className="font-mono text-[0.625rem] tracking-[0.06em] text-text-muted uppercase">
                    {entry.total} total · P{entry.projects} A{entry.articles} L{entry.learning} E
                    {entry.experiments}
                  </p>
                </div>
                <TagRenameForm tag={entry.tag} />
                <StatusActions
                  id={entry.tag}
                  status="published"
                  itemLabel={`tag “${entry.tag}”`}
                  onDelete={deleteTagAction}
                />
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
