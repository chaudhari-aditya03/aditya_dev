"use client";

import { ALLOWED_DEMO_KEYS } from "@/config/demo-registry";
import type { ExperimentAdminDTO } from "@/features/experiments/experiment.types";
import { saveExperiment } from "@/features/admin/content-actions";
import { AdminForm } from "@/components/admin/admin-form";
import { adminFieldError } from "@/components/admin/field-errors";
import {
  CheckboxField,
  ImageField,
  SectionTitle,
  SelectField,
  SeoFields,
  StringListField,
  TextareaField,
  TextField,
} from "@/components/admin/fields";
import { Panel } from "@/components/ui/panel";

export interface ExperimentFormProps {
  initial: ExperimentAdminDTO | null;
  categories: Array<{ slug: string; name: string }>;
}

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

const DEMO_OPTIONS = [
  { value: "", label: "No live demo (write-up only)" },
  ...ALLOWED_DEMO_KEYS.map((key) => ({ value: key, label: `Interactive demo: ${key}` })),
];

export function ExperimentForm({ initial, categories }: ExperimentFormProps) {
  return (
    <AdminForm
      action={saveExperiment}
      successPath="/admin/experiments"
      submitLabel={initial ? "Save experiment" : "Create experiment"}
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
            <div className="grid gap-5 md:grid-cols-2">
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
                label="Demo"
                name="demoKey"
                options={DEMO_OPTIONS}
                defaultValue={initial?.demoKey ?? ""}
                hint="Only allow-listed demo keys can render interactive widgets."
                error={adminFieldError(fieldErrors, "demoKey")}
              />
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <StringListField
                label="Technologies"
                name="techStack"
                defaultValue={initial?.techStack}
                error={adminFieldError(fieldErrors, "techStack")}
              />
              <StringListField
                label="Tags"
                name="tags"
                defaultValue={initial?.tags}
                error={adminFieldError(fieldErrors, "tags")}
              />
            </div>
            <ImageField
              label="Thumbnail"
              name="thumbnail"
              defaultValue={initial?.thumbnail}
              error={adminFieldError(fieldErrors, "thumbnail")}
            />
          </Panel>

          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>Write-up & links</SectionTitle>
            <TextareaField
              label="Description (markdown)"
              name="description"
              defaultValue={initial?.description}
              rows={12}
              markdown
              hint="Publishing requires at least 60 characters."
              error={adminFieldError(fieldErrors, "description")}
            />
            <div className="grid gap-5 md:grid-cols-2">
              <TextField
                label="External demo URL (optional)"
                name="externalDemoUrl"
                defaultValue={initial?.externalDemoUrl}
                placeholder="https://…"
                error={adminFieldError(fieldErrors, "externalDemoUrl")}
              />
              <TextField
                label="Repository URL (optional)"
                name="repoUrl"
                defaultValue={initial?.repoUrl}
                placeholder="https://github.com/…"
                error={adminFieldError(fieldErrors, "repoUrl")}
              />
            </div>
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
              <TextField
                label="Display order"
                name="order"
                type="number"
                defaultValue={initial?.order ?? 0}
              />
            </div>
            <div className="flex flex-col gap-2">
              <CheckboxField
                label="Featured experiment"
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
            <SeoFields defaultValue={initial?.seo} />
          </Panel>
        </div>
      )}
    </AdminForm>
  );
}
