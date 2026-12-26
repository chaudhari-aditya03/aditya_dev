import { getLearningResourceBySlug } from "@/features/learning/learning.queries";
import { renderOgCard } from "@/lib/og";

/** Learning-resource Open Graph card (1200×630 PNG) with long-lived CDN caching. */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const resolution = await getLearningResourceBySlug(slug);
  if (resolution.status !== "found") {
    return new Response("Not found", { status: 404 });
  }

  const resource = resolution.data;
  const image = renderOgCard({
    kicker: "LEARNING",
    eyebrow: `${resource.categorySlug.replace(/-/g, " ")} · ${resource.kind}`,
    title: resource.title,
    description: resource.summary,
    footer: resource.isSample ? "Sample resource — pending review" : null,
  });
  image.headers.set(
    "Cache-Control",
    "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
  );
  return image;
}
