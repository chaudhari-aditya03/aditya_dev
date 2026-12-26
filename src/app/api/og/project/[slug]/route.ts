import { PROJECT_STAGE_LABELS } from "@/config/labels";
import { getProjectBySlug } from "@/features/projects/project.queries";
import { renderOgCard } from "@/lib/og";

/** Project-specific Open Graph card (1200×630 PNG) with long-lived CDN caching. */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const resolution = await getProjectBySlug(slug);
  if (resolution.status !== "found") {
    return new Response("Not found", { status: 404 });
  }

  const project = resolution.data;
  const image = renderOgCard({
    kicker: "CASE STUDY",
    eyebrow: `${project.categorySlug.replace(/-/g, " ")} · ${PROJECT_STAGE_LABELS[project.stage]}`,
    title: project.title,
    description: project.summary,
    footer: project.isSample ? "Sample case study — pending review" : null,
  });
  image.headers.set(
    "Cache-Control",
    "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
  );
  return image;
}
