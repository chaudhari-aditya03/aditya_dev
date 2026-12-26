import type { Metadata } from "next";
import { getCachedAboutData } from "@/features/about/about.service";
import { buildPageMetadata } from "@/lib/seo";
import { AboutView } from "@/components/about/about-view";

const title = "About — The story behind the desk";
const description =
  "The story, journey, education, beliefs, development philosophy, goals, and résumé of Aditya Bapusaheb Chaudhari, full-stack software developer.";

export const metadata: Metadata = buildPageMetadata({
  title,
  description,
  path: "/about",
});

export default async function AboutPage() {
  const data = await getCachedAboutData();
  return <AboutView data={data} />;
}
