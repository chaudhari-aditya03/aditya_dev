"use client";

import { SOCIAL_PLATFORMS } from "@/config/content";
import { ALLOWED_ICON_KEYS } from "@/config/icons";
import type { ActivityAdminDTO } from "@/features/activities/activity.types";
import type { CollaborationOpportunityAdminDTO } from "@/features/collaboration/collaboration.types";
import type { EducationAdminDTO } from "@/features/education/education.service";
import type { ExperienceAdminDTO } from "@/features/experience/experience.service";
import type { SkillAdminDTO } from "@/features/skills/skill.service";
import type { SocialLinkAdminDTO } from "@/features/social-links/social-link.service";
import {
  saveActivity,
  saveEducation,
  saveExperience,
  saveOpportunity,
  saveSkill,
  saveSocialLink,
} from "@/features/admin/simple-actions";
import { AdminForm } from "@/components/admin/admin-form";
import { adminFieldError } from "@/components/admin/field-errors";
import {
  CheckboxField,
  SectionTitle,
  SelectField,
  StringListField,
  TextareaField,
  TextField,
} from "@/components/admin/fields";
import { Panel } from "@/components/ui/panel";

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

const ICON_OPTIONS = [
  { value: "", label: "No icon" },
  ...ALLOWED_ICON_KEYS.map((key) => ({ value: key, label: key })),
];

type CategoryOption = { slug: string; name: string };

function categorySelect(categories: CategoryOption[], initial?: string | null, error?: string) {
  return (
    <SelectField
      label="Category"
      name="categorySlug"
      options={categories.map((category) => ({ value: category.slug, label: category.name }))}
      defaultValue={initial ?? categories[0]?.slug ?? ""}
      required
      error={error}
    />
  );
}

/* ---------------- Activities ---------------- */

export function ActivityForm({
  initial,
  categories,
}: {
  initial: ActivityAdminDTO | null;
  categories: CategoryOption[];
}) {
  return (
    <AdminForm
      action={saveActivity}
      successPath="/admin/activities"
      submitLabel={initial ? "Save activity" : "Create activity"}
    >
      {(fieldErrors) => (
        <div className="flex flex-col gap-8">
          <input type="hidden" name="id" value={initial?.id ?? ""} readOnly />
          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>Activity</SectionTitle>
            <TextField
              label="Title"
              name="title"
              defaultValue={initial?.title}
              required
              error={adminFieldError(fieldErrors, "title")}
            />
            <TextareaField
              label="Description (optional)"
              name="description"
              defaultValue={initial?.description}
              rows={3}
              error={adminFieldError(fieldErrors, "description")}
            />
            <div className="grid gap-5 md:grid-cols-3">
              {categorySelect(
                categories,
                initial?.categorySlug,
                adminFieldError(fieldErrors, "categorySlug"),
              )}
              <TextField
                label="Occurred at"
                name="occurredAt"
                type="datetime-local"
                defaultValue={initial ? initial.occurredAt.slice(0, 16) : ""}
                required
                error={adminFieldError(fieldErrors, "occurredAt")}
              />
              <SelectField
                label="Source"
                name="source"
                options={[
                  { value: "manual", label: "Manual" },
                  { value: "github", label: "GitHub" },
                  { value: "seed", label: "Seed" },
                ]}
                defaultValue={initial?.source ?? "manual"}
              />
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <TextField
                label="Link label (optional)"
                name="linkLabel"
                defaultValue={initial?.link?.label}
              />
              <TextField
                label="Link URL (optional)"
                name="linkUrl"
                defaultValue={initial?.link?.href}
                placeholder="https://… or /path"
                error={adminFieldError(fieldErrors, "link")}
              />
            </div>
            <TextField
              label="Source reference (optional, internal)"
              name="sourceRef"
              defaultValue={initial?.sourceRef}
            />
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
                  label="Sample content (labelled)"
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
          </Panel>
        </div>
      )}
    </AdminForm>
  );
}

/* ---------------- Opportunities ---------------- */

export function OpportunityForm({
  initial,
  categories,
}: {
  initial: CollaborationOpportunityAdminDTO | null;
  categories: CategoryOption[];
}) {
  return (
    <AdminForm
      action={saveOpportunity}
      successPath="/admin/opportunities"
      submitLabel={initial ? "Save opportunity" : "Create opportunity"}
    >
      {(fieldErrors) => (
        <div className="flex flex-col gap-8">
          <input type="hidden" name="id" value={initial?.id ?? ""} readOnly />
          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>Opportunity</SectionTitle>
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
                error={adminFieldError(fieldErrors, "slug")}
              />
            </div>
            <TextareaField
              label="Summary (shown on the card)"
              name="summary"
              defaultValue={initial?.summary}
              required
              rows={3}
              error={adminFieldError(fieldErrors, "summary")}
            />
            <TextareaField
              label="Description (markdown)"
              name="description"
              defaultValue={initial?.description}
              rows={10}
              markdown
              hint="Publishing requires at least 40 characters."
              error={adminFieldError(fieldErrors, "description")}
            />
            <div className="grid gap-5 md:grid-cols-3">
              {categorySelect(
                categories,
                initial?.categorySlug,
                adminFieldError(fieldErrors, "categorySlug"),
              )}
              <SelectField
                label="Progress"
                name="progress"
                options={[
                  { value: "open", label: "Open" },
                  { value: "in-progress", label: "In progress" },
                  { value: "completed", label: "Completed" },
                ]}
                defaultValue={initial?.progress ?? "open"}
              />
              <TextField
                label="Display order"
                name="order"
                type="number"
                defaultValue={initial?.order ?? 0}
              />
            </div>
            <StringListField
              label="Skills needed"
              name="skillsNeeded"
              defaultValue={initial?.skillsNeeded}
            />
            <div className="grid gap-5 md:grid-cols-2">
              <StringListField
                label="Link labels (one per line, max 3)"
                name="linkLabels"
                defaultValue={(initial?.links ?? []).map((link) => link.label)}
              />
              <StringListField
                label="Link URLs (one per line, max 3)"
                name="linkUrls"
                defaultValue={(initial?.links ?? []).map((link) => link.url)}
              />
            </div>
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
                  label="Sample invitation (labelled)"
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
          </Panel>
        </div>
      )}
    </AdminForm>
  );
}

/* ---------------- Experience ---------------- */

export function ExperienceForm({ initial }: { initial: ExperienceAdminDTO | null }) {
  return (
    <AdminForm
      action={saveExperience}
      successPath="/admin/experience"
      submitLabel={initial ? "Save experience" : "Create experience"}
    >
      {(fieldErrors) => (
        <div className="flex flex-col gap-8">
          <input type="hidden" name="id" value={initial?.id ?? ""} readOnly />
          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>Role</SectionTitle>
            <div className="grid gap-5 md:grid-cols-2">
              <TextField
                label="Company"
                name="company"
                defaultValue={initial?.company}
                required
                error={adminFieldError(fieldErrors, "company")}
              />
              <TextField
                label="Company URL (optional)"
                name="companyUrl"
                defaultValue={initial?.companyUrl}
                placeholder="https://…"
                error={adminFieldError(fieldErrors, "companyUrl")}
              />
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              <TextField
                label="Role title"
                name="role"
                defaultValue={initial?.role}
                required
                error={adminFieldError(fieldErrors, "role")}
              />
              <TextField
                label="Employment type (optional)"
                name="employmentType"
                defaultValue={initial?.employmentType}
              />
              <TextField
                label="Location (optional)"
                name="location"
                defaultValue={initial?.location}
              />
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              <TextField
                label="Start date (optional)"
                name="startDate"
                type="date"
                defaultValue={initial?.startDate?.slice(0, 10) ?? ""}
                error={adminFieldError(fieldErrors, "startDate")}
              />
              <TextField
                label="End date (optional)"
                name="endDate"
                type="date"
                defaultValue={initial?.endDate?.slice(0, 10) ?? ""}
                error={adminFieldError(fieldErrors, "endDate")}
              />
              <TextField
                label="Display order"
                name="order"
                type="number"
                defaultValue={initial?.order ?? 0}
              />
            </div>
            <CheckboxField
              label="This is the current role"
              name="isCurrent"
              defaultChecked={initial?.isCurrent}
              hint="Current roles cannot have an end date."
            />
            <TextareaField
              label="Summary (optional)"
              name="summary"
              defaultValue={initial?.summary}
              rows={2}
            />
            <TextareaField
              label="Description (optional)"
              name="description"
              defaultValue={initial?.description}
              rows={5}
            />
            <div className="grid gap-5 md:grid-cols-2">
              <StringListField label="Skills used" name="skills" defaultValue={initial?.skills} />
              <StringListField
                label="Achievements"
                name="achievements"
                defaultValue={initial?.achievements}
              />
            </div>
            <CheckboxField
              label="Visible on the public journey"
              name="visible"
              defaultChecked={initial?.visible !== false}
            />
          </Panel>
        </div>
      )}
    </AdminForm>
  );
}

/* ---------------- Education ---------------- */

export function EducationForm({ initial }: { initial: EducationAdminDTO | null }) {
  return (
    <AdminForm
      action={saveEducation}
      successPath="/admin/education"
      submitLabel={initial ? "Save education" : "Create education"}
    >
      {(fieldErrors) => (
        <div className="flex flex-col gap-8">
          <input type="hidden" name="id" value={initial?.id ?? ""} readOnly />
          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>Education</SectionTitle>
            <div className="grid gap-5 md:grid-cols-2">
              <TextField
                label="Degree"
                name="degree"
                defaultValue={initial?.degree}
                required
                error={adminFieldError(fieldErrors, "degree")}
              />
              <TextField
                label="Field of study (optional)"
                name="field"
                defaultValue={initial?.field}
              />
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <TextField
                label="Institution (optional — shown only when set)"
                name="institution"
                defaultValue={initial?.institution}
              />
              <TextField
                label="Institution URL (optional)"
                name="institutionUrl"
                defaultValue={initial?.institutionUrl}
                placeholder="https://…"
              />
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              <TextField
                label="Location (optional)"
                name="location"
                defaultValue={initial?.location}
              />
              <TextField
                label="Start date (optional)"
                name="startDate"
                type="date"
                defaultValue={initial?.startDate?.slice(0, 10) ?? ""}
              />
              <TextField
                label="End date (optional)"
                name="endDate"
                type="date"
                defaultValue={initial?.endDate?.slice(0, 10) ?? ""}
              />
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <TextField
                label="Display order"
                name="order"
                type="number"
                defaultValue={initial?.order ?? 0}
              />
              <div className="flex flex-col gap-2 self-end">
                <CheckboxField
                  label="Currently studying"
                  name="isCurrent"
                  defaultChecked={initial?.isCurrent}
                />
                <CheckboxField
                  label="Visible on the public journey"
                  name="visible"
                  defaultChecked={initial?.visible !== false}
                />
              </div>
            </div>
            <TextareaField
              label="Description (optional)"
              name="description"
              defaultValue={initial?.description}
              rows={4}
            />
            <StringListField
              label="Highlights"
              name="highlights"
              defaultValue={initial?.highlights}
            />
          </Panel>
        </div>
      )}
    </AdminForm>
  );
}

/* ---------------- Skills ---------------- */

export function SkillForm({
  initial,
  categories,
}: {
  initial: SkillAdminDTO | null;
  categories: CategoryOption[];
}) {
  return (
    <AdminForm
      action={saveSkill}
      successPath="/admin/skills"
      submitLabel={initial ? "Save skill" : "Create skill"}
    >
      {(fieldErrors) => (
        <div className="flex flex-col gap-8">
          <input type="hidden" name="id" value={initial?.id ?? ""} readOnly />
          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>Skill</SectionTitle>
            <div className="grid gap-5 md:grid-cols-2">
              <TextField
                label="Name"
                name="name"
                defaultValue={initial?.name}
                required
                error={adminFieldError(fieldErrors, "name")}
              />
              <TextField
                label="Slug"
                name="slug"
                defaultValue={initial?.slug}
                required
                error={adminFieldError(fieldErrors, "slug")}
              />
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              {categorySelect(
                categories,
                initial?.categorySlug,
                adminFieldError(fieldErrors, "categorySlug"),
              )}
              <SelectField
                label="Icon"
                name="iconKey"
                options={ICON_OPTIONS}
                defaultValue={initial?.iconKey ?? ""}
              />
              <TextField
                label="Display order"
                name="order"
                type="number"
                defaultValue={initial?.order ?? 0}
              />
            </div>
            <TextareaField
              label="Description"
              name="description"
              defaultValue={initial?.description}
              required
              rows={3}
              hint="20–320 characters — shown in the Stack Explorer."
              error={adminFieldError(fieldErrors, "description")}
            />
            <TextField
              label="Usage note (optional)"
              name="usageNote"
              defaultValue={initial?.usageNote}
              hint="Where this skill shows up in real work."
            />
            <div className="flex flex-col gap-2">
              <CheckboxField
                label="Core skill (hero/terminal shortlists)"
                name="isCore"
                defaultChecked={initial?.isCore}
              />
              <CheckboxField
                label="Visible in the Stack Explorer"
                name="visible"
                defaultChecked={initial?.visible !== false}
              />
            </div>
          </Panel>
        </div>
      )}
    </AdminForm>
  );
}

/* ---------------- Social links ---------------- */

export function SocialLinkForm({ initial }: { initial: SocialLinkAdminDTO | null }) {
  return (
    <AdminForm
      action={saveSocialLink}
      successPath="/admin/social-links"
      submitLabel={initial ? "Save social link" : "Create social link"}
    >
      {(fieldErrors) => (
        <div className="flex flex-col gap-8">
          <input type="hidden" name="id" value={initial?.id ?? ""} readOnly />
          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>Social link</SectionTitle>
            <div className="grid gap-5 md:grid-cols-2">
              <SelectField
                label="Platform"
                name="platform"
                options={SOCIAL_PLATFORMS.map((platform) => ({ value: platform, label: platform }))}
                defaultValue={initial?.platform ?? "website"}
                error={adminFieldError(fieldErrors, "platform")}
              />
              <TextField
                label="Label"
                name="label"
                defaultValue={initial?.label}
                required
                hint="Shown publicly, e.g. GitHub."
                error={adminFieldError(fieldErrors, "label")}
              />
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <TextField
                label="URL (leave empty until configured)"
                name="url"
                defaultValue={initial?.url}
                placeholder="https://…"
                error={adminFieldError(fieldErrors, "url")}
              />
              <SelectField
                label="Icon"
                name="iconKey"
                options={ICON_OPTIONS}
                defaultValue={initial?.iconKey ?? ""}
              />
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <TextField
                label="Display order"
                name="order"
                type="number"
                defaultValue={initial?.order ?? 0}
              />
              <div className="self-end">
                <CheckboxField
                  label="Visible publicly (requires a URL)"
                  name="visible"
                  defaultChecked={initial?.visible}
                  error={adminFieldError(fieldErrors, "visible")}
                />
              </div>
            </div>
            <p className="text-xs leading-relaxed text-text-muted">
              Unconfigured links stay hidden everywhere — the public site never renders dead
              placeholder anchors.
            </p>
          </Panel>
        </div>
      )}
    </AdminForm>
  );
}
