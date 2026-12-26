import { connection } from "next/server";
import { categoryLabel } from "@/config/labels";
import { listAdminArticles } from "@/features/articles/article.service";
import { getVisibleCategories } from "@/features/taxonomy/taxonomy.queries";
import { formatLongDate } from "@/lib/format";
import { ModuleList } from "@/components/admin/module-list";
import { deleteArticleAction, setArticleStatus } from "@/features/admin/content-actions";
import { Badge } from "@/components/ui/badge";

export const instant = false;
export const metadata = { title: "Articles — Admin", robots: { index: false, follow: false } };

export default async function AdminArticlesPage() {
  await connection();
  const [articles, categories] = await Promise.all([
    listAdminArticles(),
    getVisibleCategories("article"),
  ]);

  return (
    <ModuleList
      title="Articles"
      description="Journal entries in every state. Publishing requires at least 200 characters of body content."
      newHref="/admin/articles/new"
      newLabel="New article"
      basePath="/admin/articles"
      emptyTitle="No articles yet"
      emptyDescription="Write the first journal entry as a draft, preview it, then publish."
      previewHref={(id) => `/admin/articles/${id}/preview`}
      statusActions={{
        onPublish: setArticleStatus,
        onUnpublish: setArticleStatus,
        onArchive: setArticleStatus,
        onDelete: deleteArticleAction,
      }}
      rows={articles.map((article) => ({
        id: article.id,
        title: article.title,
        subtitle: `/journal/${article.slug}`,
        badges: (
          <>
            {article.isSample ? <Badge variant="sample">Sample</Badge> : null}
            {article.featured ? <Badge variant="accent">Featured</Badge> : null}
            {article.needsReview ? <Badge variant="warning">Review</Badge> : null}
          </>
        ),
        meta: `${categoryLabel(categories, article.categorySlug)} · ${article.readingTimeMinutes} min · ${formatLongDate(article.updatedAt) ?? "—"}`,
        status: article.status,
      }))}
    />
  );
}
