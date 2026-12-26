"use client";

import { DIFFICULTY_LABELS, LEARNING_KIND_LABELS } from "@/config/labels";
import { LEARNING_DIFFICULTIES, LEARNING_KINDS } from "@/config/content";
import type { LearningResourceAdminDTO } from "@/features/learning/learning.types";
import { saveLearning } from "@/features/admin/content-actions";
import { AdminForm } from "@/components/admin/admin-form";
import { adminFieldError } from "@/components/admin/field-errors";
import {
  CheckboxField,
  RepeatableFields,
  SectionTitle,
  SelectField,
  SeoFields,
  StringListField,
  TextareaField,
  TextField,
} from "@/components/admin/fields";
import { Panel } from "@/components/ui/panel";

export interface LearningFormProps {
  initial: LearningResourceAdminDTO | null;
  categories: Array<{ slug: string; name: string }>;
}

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

export function LearningForm({ initial, categories }: LearningFormProps) {
  return (
    <AdminForm
      action={saveLearning}
      successPath="/admin/learning"
      submitLabel={initial ? "Save resource" : "Create resource"}
    >
      {(fieldErrors) => (
        <div className="flex flex-col gap-8">
          <input type="hidden" name="id" value={initial?.id ?? ""} readOnly />

          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>Basics</SectionTitle>
            <div className="grid gap-5 md:grid-cols-2">
              <TextField
                label="Title"
                name="title"
                defaultValue={initial?.title}
                required
                error={adminFieldError(fieldErrors, "title")}
              />
              <TextField
                label="Slug"
                name="slug"
                defaultValue={initial?.slug}
                required
                hint="Renames 308-redirect the old slug."
                error={adminFieldError(fieldErrors, "slug")}
              />
            </div>
            <TextareaField
              label="Summary (shown on cards)"
              name="summary"
              defaultValue={initial?.summary}
              required
              rows={3}
              error={adminFieldError(fieldErrors, "summary")}
            />
            <div className="grid gap-5 md:grid-cols-3">
              <SelectField
                label="Category"
                name="categorySlug"
                options={categories.map((category) => ({
                  value: category.slug,
                  label: category.name,
                }))}
                defaultValue={initial?.categorySlug}
                required
                error={adminFieldError(fieldErrors, "categorySlug")}
              />
              <SelectField
                label="Kind"
                name="kind"
                options={LEARNING_KINDS.map((kind) => ({
                  value: kind,
                  label: LEARNING_KIND_LABELS[kind],
                }))}
                defaultValue={initial?.kind ?? "note"}
                error={adminFieldError(fieldErrors, "kind")}
              />
              <SelectField
                label="Difficulty"
                name="difficulty"
                options={LEARNING_DIFFICULTIES.map((level) => ({
                  value: level,
                  label: DIFFICULTY_LABELS[level],
                }))}
                defaultValue={initial?.difficulty ?? "beginner"}
                error={adminFieldError(fieldErrors, "difficulty")}
              />
            </div>
            <StringListField
              label="Tags"
              name="tags"
              defaultValue={initial?.tags}
              error={adminFieldError(fieldErrors, "tags")}
            />
          </Panel>

          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>Content</SectionTitle>
            <TextareaField
              label="Body (markdown)"
              name="content"
              defaultValue={initial?.content}
              rows={14}
              markdown
              hint="Publishing requires at least 100 characters. Raw HTML is never rendered."
              error={adminFieldError(fieldErrors, "content")}
            />
            <RepeatableFields
              label="Roadmap steps"
              name="roadmapSteps"
              fields={[
                { key: "title", label: "Step title" },
                { key: "description", label: "Step description", textarea: true },
                {
                  key: "resourceSlugs",
                  label: "Linked resource slugs (comma-separated, optional)",
                },
              ]}
              initial={(initial?.roadmapSteps ?? []).map((step) => ({
                title: step.title,
                description: step.description,
                resourceSlugs: (step.resourceSlugs ?? []).join(", "),
              }))}
              error={adminFieldError(fieldErrors, "roadmapSteps")}
            />
            <RepeatableFields
              label="External references"
              name="externalReferences"
              fields={[
                { key: "title", label: "Reference title" },
                { key: "url", label: "URL (https://…)" },
              ]}
              initial={initial?.externalReferences ?? []}
              error={adminFieldError(fieldErrors, "externalReferences")}
            />
          </Panel>

          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>Publishing</SectionTitle>
            <div className="grid gap-5 md:grid-cols-2">
              <SelectField
                label="Status"
                name="status"
                options={STATUS_OPTIONS}
                defaultValue={initial?.status ?? "draft"}
                error={adminFieldError(fieldErrors, "status")}
              />
              <div className="flex flex-col gap-2 self-end">
                <CheckboxField
                  label="Featured resource"
                  name="featured"
                  defaultChecked={initial?.featured}
                />
                <CheckboxField
                  label="Sample content (labelled + noindexed)"
                  name="isSample"
                  defaultChecked={initial?.isSample}
                />
                <CheckboxField
                  label="Needs review (internal flag)"
                  name="needsReview"
                  defaultChecked={initial?.needsReview}
                />
              </div>
            </div>
            <SeoFields defaultValue={initial?.seo} />
          </Panel>
        </div>
      )}
    </AdminForm>
  );
}
