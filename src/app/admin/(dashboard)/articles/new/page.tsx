import { connection } from "next/server";
import { listCategoriesWithVisibility } from "@/features/taxonomy/taxonomy.service";
import { ArticleForm } from "@/components/admin/article-form";
import { AdminPageHeader } from "@/components/admin/admin-ui";

export const instant = false;
export const metadata = { title: "New article — Admin", robots: { index: false, follow: false } };

export default async function NewArticlePage() {
  await connection();
  const categories = await listCategoriesWithVisibility("article");
  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader
        title="New article"
        description="Start as a draft, preview it, then publish."
      />
      <ArticleForm initial={null} categories={categories} />
    </div>
  );
}
