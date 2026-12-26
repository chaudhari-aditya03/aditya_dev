"use client";

import type { SiteSettingsDTO } from "@/features/settings/settings.service";
import { saveSettings } from "@/features/admin/site-actions";
import { AdminForm } from "@/components/admin/admin-form";
import { adminFieldError } from "@/components/admin/field-errors";
import {
  CheckboxField,
  RepeatableFields,
  SectionTitle,
  SelectField,
  StringListField,
  TextareaField,
  TextField,
} from "@/components/admin/fields";
import { Panel } from "@/components/ui/panel";

export interface SettingsFormProps {
  initial: SiteSettingsDTO;
  /** Published projects for the latest-project picker. */
  projectOptions: Array<{ id: string; label: string }>;
}

const AVAILABILITY_OPTIONS = [
  { value: "open", label: "Open" },
  { value: "limited", label: "Limited" },
  { value: "closed", label: "Closed" },
];

export function SettingsForm({ initial, projectOptions }: SettingsFormProps) {
  const latestOptions = [
    { value: "", label: "Keep current selection" },
    ...projectOptions.map((project) => ({ value: project.id, label: project.label })),
  ];

  return (
    <AdminForm action={saveSettings} successPath="/admin/settings" submitLabel="Save settings">
      {(fieldErrors) => (
        <div className="flex flex-col gap-8">
          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>Site identity & default SEO</SectionTitle>
            <div className="grid gap-5 md:grid-cols-2">
              <TextField
                label="Site name"
                name="siteName"
                defaultValue={initial.siteName}
                required
                error={adminFieldError(fieldErrors, "siteName")}
              />
              <TextField
                label="Tagline"
                name="tagline"
                defaultValue={initial.tagline}
                required
                error={adminFieldError(fieldErrors, "tagline")}
              />
            </div>
            <TextField
              label="Default SEO title"
              name="seoTitle"
              defaultValue={initial.defaultSeo.title}
              required
              error={adminFieldError(fieldErrors, "defaultSeo.title")}
            />
            <TextareaField
              label="Default SEO description"
              name="seoDescription"
              defaultValue={initial.defaultSeo.description}
              required
              rows={2}
              error={adminFieldError(fieldErrors, "defaultSeo.description")}
            />
            <TextField
              label="Default OG image URL (optional)"
              name="seoOgImageUrl"
              defaultValue={initial.defaultSeo.ogImageUrl}
              error={adminFieldError(fieldErrors, "defaultSeo.ogImageUrl")}
            />
          </Panel>

          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>Availability</SectionTitle>
            <div className="grid gap-5 md:grid-cols-2">
              <SelectField
                label="Status"
                name="availabilityStatus"
                options={AVAILABILITY_OPTIONS}
                defaultValue={initial.availability.status}
                error={adminFieldError(fieldErrors, "availability.status")}
              />
              <TextField
                label="Availability label"
                name="availabilityLabel"
                defaultValue={initial.availability.label}
                required
                error={adminFieldError(fieldErrors, "availability.label")}
              />
            </div>
            <TextareaField
              label="Availability note (optional)"
              name="availabilityNote"
              defaultValue={initial.availability.note}
              rows={2}
              error={adminFieldError(fieldErrors, "availability.note")}
            />
            <CheckboxField
              label="Accepting collaborations (shows collaboration CTAs)"
              name="acceptingCollaborations"
              defaultChecked={initial.availability.acceptingCollaborations}
            />
          </Panel>

          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>Hero</SectionTitle>
            <TextField
              label="Status line"
              name="heroStatusLine"
              defaultValue={initial.hero.statusLine}
              required
              error={adminFieldError(fieldErrors, "hero.statusLine")}
            />
            <StringListField
              label="Heading lines"
              name="heroHeadingLines"
              defaultValue={initial.hero.headingLines}
              hint="One line per row (1–5). The approved headline renders from these lines."
              error={adminFieldError(fieldErrors, "hero.headingLines")}
            />
            <TextareaField
              label="Hero intro"
              name="heroIntro"
              defaultValue={initial.hero.intro}
              required
              rows={3}
              error={adminFieldError(fieldErrors, "hero.intro")}
            />
            <div className="grid gap-5 md:grid-cols-2">
              <TextField
                label="Primary CTA label"
                name="primaryCtaLabel"
                defaultValue={initial.hero.primaryCta.label}
                required
              />
              <TextField
                label="Primary CTA href"
                name="primaryCtaHref"
                defaultValue={initial.hero.primaryCta.href}
                required
                error={adminFieldError(fieldErrors, "hero.primaryCta.href")}
              />
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <TextField
                label="Secondary CTA label"
                name="secondaryCtaLabel"
                defaultValue={initial.hero.secondaryCta.label}
                required
              />
              <TextField
                label="Secondary CTA href"
                name="secondaryCtaHref"
                defaultValue={initial.hero.secondaryCta.href}
                required
                error={adminFieldError(fieldErrors, "hero.secondaryCta.href")}
              />
            </div>
          </Panel>

          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>Live status</SectionTitle>
            <div className="grid gap-5 md:grid-cols-2">
              <TextField
                label="Work status"
                name="workStatus"
                defaultValue={initial.liveStatus.workStatus}
                required
                error={adminFieldError(fieldErrors, "liveStatus.workStatus")}
              />
              <TextField
                label="Current focus"
                name="currentFocus"
                defaultValue={initial.liveStatus.currentFocus}
                required
                error={adminFieldError(fieldErrors, "liveStatus.currentFocus")}
              />
            </div>
            <StringListField
              label="Currently exploring"
              name="exploring"
              defaultValue={initial.liveStatus.exploring}
              error={adminFieldError(fieldErrors, "liveStatus.exploring")}
            />
            <SelectField
              label="Latest project (NOW BUILDING source)"
              name="latestProjectId"
              options={latestOptions}
              defaultValue=""
              hint="Only verified, non-sample published projects can drive the NOW BUILDING card."
            />
          </Panel>

          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>Stats & focus areas</SectionTitle>
            <RepeatableFields
              label="Stats"
              name="stats"
              fields={[
                { key: "key", label: "Key (slug)" },
                { key: "label", label: "Label" },
                { key: "value", label: "Value (number, empty = placeholder)" },
                { key: "prefix", label: "Prefix" },
                { key: "suffix", label: "Suffix" },
                { key: "note", label: "Note" },
                { key: "isPlaceholder", label: "Placeholder? (yes/no)" },
                { key: "visible", label: "Visible? (yes/no)" },
                { key: "order", label: "Order" },
              ]}
              initial={initial.stats.map((stat) => ({
                key: stat.key,
                label: stat.label,
                value: stat.value === null ? "" : String(stat.value),
                prefix: stat.prefix ?? "",
                suffix: stat.suffix ?? "",
                note: stat.note ?? "",
                isPlaceholder: stat.isPlaceholder ? "yes" : "no",
                visible: stat.visible ? "yes" : "no",
                order: String(stat.order),
              }))}
              error={adminFieldError(fieldErrors, "stats")}
            />
            <RepeatableFields
              label="Focus areas"
              name="focusAreas"
              fields={[
                { key: "title", label: "Title" },
                { key: "description", label: "Description", textarea: true },
                { key: "iconKey", label: "Icon key" },
                { key: "note", label: "Note" },
                { key: "visible", label: "Visible? (yes/no)" },
                { key: "order", label: "Order" },
              ]}
              initial={initial.focusAreas.map((area) => ({
                title: area.title,
                description: area.description,
                iconKey: area.iconKey,
                note: area.note ?? "",
                visible: area.visible ? "yes" : "no",
                order: String(area.order),
              }))}
              error={adminFieldError(fieldErrors, "focusAreas")}
            />
          </Panel>

          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>Collaboration CTA & misc</SectionTitle>
            <div className="grid gap-5 md:grid-cols-2">
              <TextField
                label="Collaboration heading"
                name="collabHeading"
                defaultValue={initial.collaborationCta.heading}
                required
              />
              <TextField
                label="Primary button label"
                name="collabPrimaryLabel"
                defaultValue={initial.collaborationCta.primaryLabel}
                required
              />
            </div>
            <TextareaField
              label="Collaboration body"
              name="collabBody"
              defaultValue={initial.collaborationCta.body}
              required
              rows={3}
            />
            <TextField
              label="Secondary button label"
              name="collabSecondaryLabel"
              defaultValue={initial.collaborationCta.secondaryLabel}
              required
            />
            <TextareaField
              label="Contact page intro (optional)"
              name="contactIntro"
              defaultValue={initial.contactIntro}
              rows={2}
              error={adminFieldError(fieldErrors, "contactIntro")}
            />
            <TextField
              label="Footer note"
              name="footerNote"
              defaultValue={initial.footerNote}
              required
              error={adminFieldError(fieldErrors, "footerNote")}
            />
            <p className="text-xs leading-relaxed text-text-muted">
              The notification email recipient is configured via environment (
              <code className="font-mono">ADMIN_NOTIFICATION_EMAIL</code>), never here — secrets
              stay out of the database.
            </p>
          </Panel>
        </div>
      )}
    </AdminForm>
  );
}
