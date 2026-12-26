"use client";

import type { ProfileDTO } from "@/features/profile/profile.service";
import { saveProfile } from "@/features/admin/site-actions";
import { AdminForm } from "@/components/admin/admin-form";
import { adminFieldError } from "@/components/admin/field-errors";
import {
  RepeatableFields,
  SectionTitle,
  StringListField,
  TextareaField,
  TextField,
} from "@/components/admin/fields";
import { Panel } from "@/components/ui/panel";

export function ProfileForm({ initial }: { initial: ProfileDTO | null }) {
  return (
    <AdminForm action={saveProfile} successPath="/admin/profile" submitLabel="Save profile">
      {(fieldErrors) => (
        <div className="flex flex-col gap-8">
          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>Identity</SectionTitle>
            <div className="grid gap-5 md:grid-cols-2">
              <TextField
                label="Full name"
                name="fullName"
                defaultValue={initial?.fullName}
                required
                error={adminFieldError(fieldErrors, "fullName")}
              />
              <TextField
                label="Headline"
                name="headline"
                defaultValue={initial?.headline}
                required
                error={adminFieldError(fieldErrors, "headline")}
              />
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              <TextField
                label="Role"
                name="role"
                defaultValue={initial?.role}
                required
                error={adminFieldError(fieldErrors, "role")}
              />
              <TextField
                label="Company name"
                name="companyName"
                defaultValue={initial?.company.name}
                required
                error={adminFieldError(fieldErrors, "company.name")}
              />
              <TextField
                label="Company URL (optional)"
                name="companyUrl"
                defaultValue={initial?.company.url}
                placeholder="https://…"
                error={adminFieldError(fieldErrors, "company.url")}
              />
            </div>
            <TextareaField
              label="Short bio (hero + terminal)"
              name="shortBio"
              defaultValue={initial?.shortBio}
              required
              rows={3}
              error={adminFieldError(fieldErrors, "shortBio")}
            />
            <div className="grid gap-5 md:grid-cols-2">
              <TextField
                label="Public email (optional)"
                name="publicEmail"
                type="email"
                defaultValue={initial?.publicEmail}
                hint="Empty hides the email everywhere publicly."
                error={adminFieldError(fieldErrors, "publicEmail")}
              />
              <TextField
                label="Location (optional)"
                name="location"
                defaultValue={initial?.location}
                error={adminFieldError(fieldErrors, "location")}
              />
            </div>
            <TextField
              label="Avatar URL (optional)"
              name="avatarUrl"
              defaultValue={initial?.avatarUrl}
              placeholder="/images/… or https://…"
              error={adminFieldError(fieldErrors, "avatarUrl")}
            />
          </Panel>

          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>Résumé</SectionTitle>
            <div className="grid gap-5 md:grid-cols-2">
              <TextField
                label="Résumé URL (optional)"
                name="resumeUrl"
                defaultValue={initial?.resume.url}
                placeholder="https://… or /resume/….pdf"
                hint="Empty shows the honest “not uploaded yet” state."
                error={adminFieldError(fieldErrors, "resume.url")}
              />
              <TextField
                label="Résumé link label"
                name="resumeLabel"
                defaultValue={initial?.resume.label}
                error={adminFieldError(fieldErrors, "resume.label")}
              />
            </div>
          </Panel>

          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>About page</SectionTitle>
            <TextareaField
              label="Story (markdown)"
              name="story"
              defaultValue={initial?.story}
              rows={12}
              markdown
              error={adminFieldError(fieldErrors, "story")}
            />
            <TextareaField
              label="Journey intro (optional)"
              name="journeyIntro"
              defaultValue={initial?.journeyIntro}
              rows={2}
              error={adminFieldError(fieldErrors, "journeyIntro")}
            />
            <TextField
              label="Pull quote (optional)"
              name="pullQuote"
              defaultValue={initial?.pullQuote}
              error={adminFieldError(fieldErrors, "pullQuote")}
            />
            <StringListField
              label="Beliefs"
              name="beliefs"
              defaultValue={initial?.beliefs}
              rows={4}
              error={adminFieldError(fieldErrors, "beliefs")}
            />
            <RepeatableFields
              label="Philosophy items"
              name="philosophy"
              fields={[
                { key: "title", label: "Title" },
                { key: "body", label: "Body", textarea: true },
              ]}
              initial={initial?.philosophy ?? []}
              error={adminFieldError(fieldErrors, "philosophy")}
            />
            <div className="grid gap-5 md:grid-cols-2">
              <StringListField
                label="Goals"
                name="goals"
                defaultValue={initial?.goals}
                error={adminFieldError(fieldErrors, "goals")}
              />
              <StringListField
                label="Interests"
                name="interests"
                defaultValue={initial?.interests}
                error={adminFieldError(fieldErrors, "interests")}
              />
            </div>
          </Panel>
        </div>
      )}
    </AdminForm>
  );
}
