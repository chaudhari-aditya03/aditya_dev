import { connection } from "next/server";
import { CATEGORY_KINDS } from "@/config/content";
import { listCategoriesWithVisibility, listTagUsage } from "@/features/taxonomy/taxonomy.service";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { TaxonomyManager, type TaxonomyKind } from "@/components/admin/taxonomy-manager";

export const instant = false;
export const metadata = { title: "Taxonomy — Admin", robots: { index: false, follow: false } };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function firstParam(value: string | string[] | undefined): string | null {
  const resolved = Array.isArray(value) ? value[0] : value;
  return resolved ?? null;
}

export default async function AdminTaxonomyPage({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const raw = await searchParams;
  const kindParam = firstParam(raw.kind);
  const selectedKind: TaxonomyKind = CATEGORY_KINDS.includes(kindParam as TaxonomyKind)
    ? (kindParam as TaxonomyKind)
    : "project";
  const editId = firstParam(raw.edit);

  const [categories, tags] = await Promise.all([
    listCategoriesWithVisibility(selectedKind),
    listTagUsage(),
  ]);
  const editing = editId ? (categories.find((category) => category.id === editId) ?? null) : null;

  return (
    <div className="mx-auto max-w-5xl">
      <AdminPageHeader
        title="Taxonomy"
        description="Categories by kind plus tag cleanup. Slug renames cascade to referencing content; deletes block while in use."
      />
      <TaxonomyManager
        selectedKind={selectedKind}
        categories={categories}
        editing={editing}
        tags={tags}
      />
    </div>
  );
}
