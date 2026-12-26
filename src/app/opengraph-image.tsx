import { OG_IMAGE_SIZE, renderOgCard } from "@/lib/og";

export const alt = "Aditya Bapusaheb Chaudhari — full-stack software developer";
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpengraphImage() {
  return renderOgCard({
    kicker: "THE WORKSPACE",
    eyebrow: "Portfolio · Lab · Learning Hub · Journal",
    title: "Building digital experiences that make ideas useful.",
    description:
      "The digital workspace of Aditya Bapusaheb Chaudhari — full-stack software developer.",
  });
}
