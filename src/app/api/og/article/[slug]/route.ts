import { getArticleBySlug } from "@/features/articles/article.queries";
import { renderOgCard } from "@/lib/og";

/** Article-specific Open Graph card (1200×630 PNG) with long-lived CDN caching. */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const resolution = await getArticleBySlug(slug);
  if (resolution.status !== "found") {
    return new Response("Not found", { status: 404 });
  }

  const article = resolution.data;
  const image = renderOgCard({
    kicker: "JOURNAL",
    eyebrow: article.categorySlug.replace(/-/g, " "),
    title: article.title,
    description: article.excerpt,
    footer: article.isSample ? "Sample entry — pending review" : null,
  });
  image.headers.set(
    "Cache-Control",
    "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
  );
  return image;
}
