import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { categoryLabel } from "@/config/labels";
import { SITE_OWNER } from "@/lib/constants";
import { getAdminArticleById, listAdminArticles } from "@/features/articles/article.service";
import { getVisibleCategories } from "@/features/taxonomy/taxonomy.queries";
import { getPublicProfile } from "@/features/profile/profile.queries";
import { ArticleDetailView } from "@/components/journal/article-detail-view";
import { buttonStyles } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

export const instant = false;
export const metadata = {
  title: "Article preview — Admin",
  robots: { index: false, follow: false },
};

/** Draft preview: renders the shared public article view inside the admin shell. */
export default async function ArticlePreviewPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const [article, categories, all, profile] = await Promise.all([
    getAdminArticleById(id),
    getVisibleCategories("article"),
    listAdminArticles(),
    getPublicProfile(),
  ]);
  if (!article) notFound();

  const categoryName = categoryLabel(categories, article.categorySlug);
  const related = all
    .filter((item) => item.status === "published" && item.id !== article.id)
    .slice(0, 3)
    .map((item) => ({
      ...item,
      categoryName: categoryLabel(categories, item.categorySlug),
    }));

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Notice tone="info" title="Admin preview" className="max-w-2xl flex-1">
          This is exactly how the public article page renders. Status:{" "}
          <strong>{article.status}</strong>.
        </Notice>
        <Link
          href={`/admin/articles/${article.id}`}
          className={buttonStyles({ variant: "secondary", size: "md" })}
        >
          <Pencil aria-hidden="true" className="size-4" />
          Back to editing
        </Link>
      </div>
      <ArticleDetailView
        article={article}
        categoryName={categoryName}
        categories={categories}
        author={{
          name: profile?.fullName?.trim() || SITE_OWNER,
          role: profile?.role?.trim() || null,
          avatarUrl: profile?.avatarUrl ?? null,
        }}
        related={related}
      />
    </div>
  );
}
