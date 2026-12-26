"use client";

import { PROJECT_STAGE_LABELS } from "@/config/labels";
import { PROJECT_STAGES } from "@/config/content";
import type { ProjectAdminDTO } from "@/features/projects/project.types";
import { saveProject } from "@/features/admin/content-actions";
import { AdminForm } from "@/components/admin/admin-form";
import { adminFieldError } from "@/components/admin/field-errors";
import {
  CheckboxField,
  ImageField,
  RepeatableFields,
  SectionTitle,
  SelectField,
  SeoFields,
  StringListField,
  TextareaField,
  TextField,
} from "@/components/admin/fields";
import { Panel } from "@/components/ui/panel";

export interface ProjectFormProps {
  initial: ProjectAdminDTO | null;
  categories: Array<{ slug: string; name: string }>;
}

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

const STAGE_OPTIONS = PROJECT_STAGES.map((stage) => ({
  value: stage,
  label: PROJECT_STAGE_LABELS[stage],
}));

/** Project create/edit form (pattern setter for the content modules). */
export function ProjectForm({ initial, categories }: ProjectFormProps) {
  const categoryOptions = categories.map((category) => ({
    value: category.slug,
    label: category.name,
  }));

  return (
    <AdminForm
      action={saveProject}
      successPath="/admin/projects"
      submitLabel={initial ? "Save project" : "Create project"}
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
                hint="Lowercase letters, numbers, and hyphens. Renames 308-redirect the old slug."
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
                options={categoryOptions}
                defaultValue={initial?.categorySlug}
                required
                error={adminFieldError(fieldErrors, "categorySlug")}
              />
              <SelectField
                label="Stage"
                name="stage"
                options={STAGE_OPTIONS}
                defaultValue={initial?.stage ?? "in-progress"}
                error={adminFieldError(fieldErrors, "stage")}
              />
              <TextField
                label="Display order"
                name="order"
                type="number"
                defaultValue={initial?.order ?? 0}
              />
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              <TextField
                label="Stage note (optional)"
                name="stageNote"
                defaultValue={initial?.stageNote}
                error={adminFieldError(fieldErrors, "stageNote")}
              />
              <TextField
                label="Role (optional)"
                name="role"
                defaultValue={initial?.role}
                error={adminFieldError(fieldErrors, "role")}
              />
              <TextField
                label="Year (optional)"
                name="year"
                defaultValue={initial?.year}
                error={adminFieldError(fieldErrors, "year")}
              />
            </div>
          </Panel>

          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>Stack & tags</SectionTitle>
            <div className="grid gap-5 md:grid-cols-2">
              <StringListField
                label="Technologies"
                name="techStack"
                defaultValue={initial?.techStack}
                hint="One per line (at least one required)."
                error={adminFieldError(fieldErrors, "techStack")}
              />
              <StringListField
                label="Tags"
                name="tags"
                defaultValue={initial?.tags}
                error={adminFieldError(fieldErrors, "tags")}
              />
            </div>
          </Panel>

          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>Media</SectionTitle>
            <ImageField
              label="Thumbnail"
              name="thumbnail"
              defaultValue={initial?.thumbnail}
              error={adminFieldError(fieldErrors, "thumbnail")}
            />
            <RepeatableFields
              label="Gallery images"
              name="gallery"
              fields={[
                { key: "url", label: "URL" },
                { key: "alt", label: "Alt text" },
                { key: "caption", label: "Caption" },
                { key: "placeholder", label: "Placeholder? (yes/no)" },
              ]}
              initial={(initial?.gallery ?? []).map((image) => ({
                url: image.url,
                alt: image.alt,
                caption: image.caption ?? "",
                placeholder: image.isPlaceholder ? "yes" : "",
              }))}
              error={adminFieldError(fieldErrors, "gallery")}
            />
          </Panel>

          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>Case study story</SectionTitle>
            <TextareaField
              label="Overview (markdown)"
              name="overview"
              defaultValue={initial?.overview}
              rows={8}
              markdown
              error={adminFieldError(fieldErrors, "overview")}
            />
            <div className="grid gap-5 md:grid-cols-2">
              <TextareaField
                label="Problem (markdown, optional)"
                name="problem"
                defaultValue={initial?.problem}
                rows={5}
                markdown
                error={adminFieldError(fieldErrors, "problem")}
              />
              <TextareaField
                label="Solution (markdown, optional)"
                name="solution"
                defaultValue={initial?.solution}
                rows={5}
                markdown
                error={adminFieldError(fieldErrors, "solution")}
              />
            </div>
            <TextareaField
              label="Architecture summary (optional)"
              name="architectureSummary"
              defaultValue={initial?.architecture.summary}
              rows={3}
              error={adminFieldError(fieldErrors, "architecture.summary")}
            />
            <ImageField
              label="Architecture diagram (optional)"
              name="architectureDiagram"
              defaultValue={initial?.architecture.diagram}
              error={adminFieldError(fieldErrors, "architecture.diagram")}
            />
            <RepeatableFields
              label="Architecture decisions"
              name="decisions"
              fields={[
                { key: "title", label: "Decision title" },
                { key: "body", label: "Rationale", textarea: true },
              ]}
              initial={initial?.architecture.decisions ?? []}
              error={adminFieldError(fieldErrors, "architecture.decisions")}
            />
            <RepeatableFields
              label="Key features"
              name="features"
              fields={[
                { key: "title", label: "Feature title" },
                { key: "description", label: "Description", textarea: true },
              ]}
              initial={initial?.features ?? []}
              error={adminFieldError(fieldErrors, "features")}
            />
            <RepeatableFields
              label="Challenges"
              name="challenges"
              fields={[
                { key: "title", label: "Challenge title" },
                { key: "description", label: "What happened", textarea: true },
                { key: "resolution", label: "How it was handled", textarea: true },
              ]}
              initial={(initial?.challenges ?? []).map((challenge) => ({
                title: challenge.title,
                description: challenge.description,
                resolution: challenge.resolution ?? "",
              }))}
              error={adminFieldError(fieldErrors, "challenges")}
            />
          </Panel>

          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>Links</SectionTitle>
            <div className="grid gap-5 md:grid-cols-2">
              <TextField
                label="GitHub repository URL (optional)"
                name="github"
                defaultValue={initial?.links.github}
                placeholder="https://github.com/…"
                error={adminFieldError(fieldErrors, "links.github")}
              />
              <TextField
                label="Live deployment URL (optional)"
                name="liveUrl"
                defaultValue={initial?.links.live}
                placeholder="https://…"
                error={adminFieldError(fieldErrors, "links.live")}
              />
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <TextField
                label="Repository note (shown when no repo link)"
                name="repoNote"
                defaultValue={initial?.links.repoNote}
                error={adminFieldError(fieldErrors, "links.repoNote")}
              />
              <TextField
                label="Live note (shown when no live link)"
                name="liveNote"
                defaultValue={initial?.links.liveNote}
                error={adminFieldError(fieldErrors, "links.liveNote")}
              />
            </div>
            <TextareaField
              label="Sanitized notice (optional, shown publicly when set)"
              name="sanitizedNotice"
              defaultValue={initial?.sanitizedNotice}
              rows={2}
              error={adminFieldError(fieldErrors, "sanitizedNotice")}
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
                  label="Featured on homepage showcase"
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
