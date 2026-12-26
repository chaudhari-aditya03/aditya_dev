"use client";

import type { ArticleAdminDTO } from "@/features/articles/article.types";
import { saveArticle } from "@/features/admin/content-actions";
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

export interface ArticleFormProps {
  initial: ArticleAdminDTO | null;
  categories: Array<{ slug: string; name: string }>;
}

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

export function ArticleForm({ initial, categories }: ArticleFormProps) {
  return (
    <AdminForm
      action={saveArticle}
      successPath="/admin/articles"
      submitLabel={initial ? "Save article" : "Create article"}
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
              label="Excerpt (shown on cards + meta fallback)"
              name="excerpt"
              defaultValue={initial?.excerpt}
              required
              rows={3}
              error={adminFieldError(fieldErrors, "excerpt")}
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
              <StringListField
                label="Tags"
                name="tags"
                defaultValue={initial?.tags}
                error={adminFieldError(fieldErrors, "tags")}
              />
            </div>
            <ImageField
              label="Cover image"
              name="cover"
              defaultValue={initial?.coverImage}
              error={adminFieldError(fieldErrors, "coverImage")}
            />
          </Panel>

          <Panel padding="md" className="flex flex-col gap-5">
            <SectionTitle>Content</SectionTitle>
            <TextareaField
              label="Body (markdown)"
              name="content"
              defaultValue={initial?.content}
              rows={16}
              markdown
              hint="Publishing requires at least 200 characters. Raw HTML is never rendered."
              error={adminFieldError(fieldErrors, "content")}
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
                  label="Featured entry"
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
