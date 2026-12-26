import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye } from "lucide-react";
import { getAdminArticleById } from "@/features/articles/article.service";
import { listCategoriesWithVisibility } from "@/features/taxonomy/taxonomy.service";
import { ArticleForm } from "@/components/admin/article-form";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { buttonStyles } from "@/components/ui/button";

export const instant = false;
export const metadata = { title: "Edit article — Admin", robots: { index: false, follow: false } };

export default async function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const [article, categories] = await Promise.all([
    getAdminArticleById(id),
    listCategoriesWithVisibility("article"),
  ]);
  if (!article) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <AdminPageHeader
        title={`Edit: ${article.title}`}
        description={`Status: ${article.status} · /journal/${article.slug}`}
        action={
          <Link
            href={`/admin/articles/${article.id}/preview`}
            className={buttonStyles({ variant: "secondary", size: "md" })}
          >
            <Eye aria-hidden="true" className="size-4" />
            Preview draft
          </Link>
        }
      />
      <ArticleForm initial={article} categories={categories} />
    </div>
  );
}
