"use client";

import { updateMessageAction, updateRequestAction } from "@/features/admin/site-actions";
import { AdminForm } from "@/components/admin/admin-form";
import { adminFieldError } from "@/components/admin/field-errors";
import { SelectField, TextareaField } from "@/components/admin/fields";
import { Panel } from "@/components/ui/panel";
import { SectionTitle } from "@/components/admin/fields";

export interface SubmissionStatusFormProps {
  kind: "request" | "message";
  id: string;
  status: string;
  adminNotes: string | null;
  statusOptions: Array<{ value: string; label: string }>;
  successPath: string;
}

/** Status + internal-notes updater for inbox detail pages. */
export function SubmissionStatusForm({
  kind,
  id,
  status,
  adminNotes,
  statusOptions,
  successPath,
}: SubmissionStatusFormProps) {
  return (
    <Panel padding="md">
      <SectionTitle>Triage</SectionTitle>
      <div className="mt-4">
        <AdminForm
          action={kind === "request" ? updateRequestAction : updateMessageAction}
          successPath={successPath}
          submitLabel="Save triage"
        >
          {(fieldErrors) => (
            <div className="flex flex-col gap-5">
              <input type="hidden" name="id" value={id} readOnly />
              <SelectField
                label="Status"
                name="status"
                options={statusOptions}
                defaultValue={status}
                error={adminFieldError(fieldErrors, "status")}
              />
              <TextareaField
                label="Admin notes (internal only)"
                name="adminNotes"
                defaultValue={adminNotes}
                rows={4}
                placeholder="Not shown to the sender — context for the next review."
                error={adminFieldError(fieldErrors, "adminNotes")}
              />
            </div>
          )}
        </AdminForm>
      </div>
    </Panel>
  );
}
