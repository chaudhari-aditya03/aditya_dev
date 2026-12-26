/**
 * Sample Lab experiments. `demoKey` values must be in the static demo registry
 * (`src/config/demo-registry.ts`); thumbnails are generated placeholder WebPs.
 */

const SEED_TIME = new Date("2025-12-01T09:00:00.000Z");

function placeholderThumb(url: string, alt: string) {
  return { url, alt, isPlaceholder: true, width: 1200, height: 750 };
}

export const SEED_EXPERIMENTS: Record<string, unknown>[] = [
  {
    seedKey: "experiment:easing-lab",
    title: "Easing Lab",
    slug: "easing-lab",
    previousSlugs: [],
    summary:
      "An interactive placeholder for comparing cubic-bezier easing curves side by side, with timing previews and copyable CSS values.",
    categorySlug: "animation",
    tags: ["animation", "css", "interaction"],
    techStack: ["React", "TypeScript", "CSS"],
    thumbnail: placeholderThumb(
      "/images/experiments/easing-lab.webp",
      "Placeholder mockup for the Easing Lab experiment",
    ),
    description: `## What this experiment explores

Easing Lab is a sample interactive demo for exploring how timing curves change the feel of motion. Adjust the curve handles, watch a preview move, and compare the result against common presets.

> Sample experiment — demo behaviour and description are placeholders for owner review.

## Why it is useful

Small changes to an easing curve can make an interface feel abrupt or sluggish. Seeing several curves animated at the same duration side by side makes those differences much easier to judge than reading a number in code.

## Accessibility notes

The demo respects reduced-motion preferences by offering an instant state change when motion is reduced. Timing values are always shown as text as well as animated so the information is not motion-dependent.`,
    demoKey: "easing-lab",
    externalDemoUrl: null,
    repoUrl: null,
    featured: true,
    order: 0,
    status: "published",
    publishedAt: new Date("2025-12-17T09:00:00.000Z"),
    isSample: true,
    needsReview: true,
    seo: {
      title: "Easing Lab — Sample Lab Experiment",
      description: "Sample interactive easing visualizer placeholder pending owner review.",
      noIndex: true,
    },
    createdAt: SEED_TIME,
  },
  {
    seedKey: "experiment:contrast-check",
    title: "Contrast Check",
    slug: "contrast-check",
    previousSlugs: [],
    summary:
      "A sample accessibility helper for checking foreground and background colour contrast against common WCAG thresholds.",
    categorySlug: "utility",
    tags: ["accessibility", "color", "utility"],
    techStack: ["React", "TypeScript"],
    thumbnail: placeholderThumb(
      "/images/experiments/contrast-check.webp",
      "Placeholder mockup for the Contrast Check experiment",
    ),
    description: `## What this experiment explores

Contrast Check is a sample utility concept for testing colour pairs against WCAG contrast ratios. Enter two colours, see the computed ratio, and read a plain-language result for normal and large text.

> Sample experiment — demo behaviour and description are placeholders for owner review.

## Why it is useful

Colour contrast is easy to overlook while iterating on a visual theme. A quick check while choosing tokens helps catch unreadable combinations before they reach real content.

## Scope limits

The sample covers solid foreground and background colours only. Translucent layers, gradients, and text over photographs require more careful manual review.`,
    demoKey: "contrast-check",
    externalDemoUrl: null,
    repoUrl: null,
    featured: true,
    order: 1,
    status: "published",
    publishedAt: new Date("2025-12-15T09:00:00.000Z"),
    isSample: true,
    needsReview: true,
    seo: {
      title: "Contrast Check — Sample Lab Experiment",
      description: "Sample accessibility contrast checker placeholder pending owner review.",
      noIndex: true,
    },
    createdAt: SEED_TIME,
  },
  {
    seedKey: "experiment:grid-composer",
    title: "Grid Composer",
    slug: "grid-composer",
    previousSlugs: [],
    summary:
      "A sample CSS layout playground for adjusting grid columns, gaps, and alignment while reading the generated stylesheet as you go.",
    categorySlug: "ui",
    tags: ["css", "layout", "playground"],
    techStack: ["React", "TypeScript", "CSS"],
    thumbnail: placeholderThumb(
      "/images/experiments/grid-composer.webp",
      "Placeholder mockup for the Grid Composer experiment",
    ),
    description: `## What this experiment explores

Grid Composer is a sample layout playground. Change the number of columns, column and row gaps, and alignment to see how a responsive CSS grid responds to different container widths.

> Sample experiment — demo behaviour and description are placeholders for owner review.

## Why it is useful

Writing grid declarations by hand is straightforward, but judging the result often requires resizing the browser repeatedly. A compact playground keeps the controls and the preview next to the generated CSS so the relationship is easy to see.

## Scope limits

The experiment focuses on layout properties only. It is not a full CSS generator and does not attempt to replace testing in a real page with real content.`,
    demoKey: "grid-composer",
    externalDemoUrl: null,
    repoUrl: null,
    featured: false,
    order: 2,
    status: "published",
    publishedAt: new Date("2025-12-10T09:00:00.000Z"),
    isSample: true,
    needsReview: true,
    seo: {
      title: "Grid Composer — Sample Lab Experiment",
      description: "Sample CSS grid layout playground placeholder pending owner review.",
      noIndex: true,
    },
    createdAt: SEED_TIME,
  },
];
