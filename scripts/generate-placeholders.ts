import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import sharp from "sharp";

/**
 * Generate blueprint-style placeholder artwork as WebP via `sharp`.
 * Output is checked into `public/images/...`; run with
 * `npm run generate:placeholders` if the art needs to be regenerated.
 */

const WIDTH = 1200;
const HEIGHT = 750;
const OG_HEIGHT = 630;

interface PlaceholderSpec {
  slug: string;
  title: string;
  subtitle: string;
  accent: string;
  background: string;
  kind: "projects" | "experiments";
}

const PROJECTS: PlaceholderSpec[] = [
  {
    slug: "ecomax-ecare-crm",
    title: "Ecomax E-Care CRM",
    subtitle: "Sanitized full-stack case-study placeholder",
    accent: "#38bdf8",
    background: "#0b1120",
    kind: "projects",
  },
  {
    slug: "maison-luxora",
    title: "Maison Luxora",
    subtitle: "Sample commerce experience placeholder",
    accent: "#f59e0b",
    background: "#1c1917",
    kind: "projects",
  },
  {
    slug: "medipulse",
    title: "MediPulse",
    subtitle: "Sample health-tech dashboard placeholder",
    accent: "#34d399",
    background: "#06201a",
    kind: "projects",
  },
  {
    slug: "sentinelx",
    title: "SentinelX",
    subtitle: "Sample security-backend placeholder",
    accent: "#a78bfa",
    background: "#140f2d",
    kind: "projects",
  },
  {
    slug: "devatlas-lab",
    title: "DevAtlas (experimental)",
    subtitle: "Sample AI developer utility placeholder",
    accent: "#f472b6",
    background: "#24101c",
    kind: "projects",
  },
  {
    slug: "limegrid-ui",
    title: "LimeGrid UI Experiments",
    subtitle: "Sample frontend interaction study placeholder",
    accent: "#a3e635",
    background: "#14200a",
    kind: "projects",
  },
];

const EXPERIMENTS: PlaceholderSpec[] = [
  {
    slug: "easing-lab",
    title: "Easing Lab",
    subtitle: "Interactive cubic-bezier visualizer placeholder",
    accent: "#22d3ee",
    background: "#081c24",
    kind: "experiments",
  },
  {
    slug: "contrast-check",
    title: "Contrast Check",
    subtitle: "Accessibility contrast checker placeholder",
    accent: "#fbbf24",
    background: "#231a05",
    kind: "experiments",
  },
  {
    slug: "grid-composer",
    title: "Grid Composer",
    subtitle: "CSS layout playground placeholder",
    accent: "#c084fc",
    background: "#1b0f2b",
    kind: "experiments",
  },
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildPlaceholderSvg(spec: PlaceholderSpec, width: number, height: number): string {
  const title = escapeXml(spec.title);
  const subtitle = escapeXml(spec.subtitle);
  const midX = width / 2;
  const isOg = width !== WIDTH;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M 48 0 L 0 0 0 48" fill="none" stroke="${spec.accent}" stroke-opacity="0.16" stroke-width="1"/>
    </pattern>
    <linearGradient id="fade" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${spec.accent}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="${spec.accent}" stop-opacity="0.02"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="${spec.background}"/>
  <rect width="${width}" height="${height}" fill="url(#grid)"/>
  <rect x="36" y="36" width="${width - 72}" height="${height - 72}" rx="22" fill="url(#fade)" stroke="${spec.accent}" stroke-opacity="0.45" stroke-width="2"/>
  <g stroke="${spec.accent}" stroke-opacity="0.35" stroke-width="1">
    <line x1="${midX}" y1="36" x2="${midX}" y2="${height - 36}"/>
    <line x1="36" y1="${height / 2}" x2="${width - 36}" y2="${height / 2}"/>
    <circle cx="${midX}" cy="${height / 2 - 40}" r="120" fill="none"/>
    <circle cx="${midX}" cy="${height / 2 - 40}" r="180" fill="none" stroke-dasharray="10 14"/>
  </g>
  <rect x="76" y="${height - 196}" width="${Math.min(640, width - 152)}" height="44" rx="8" fill="${spec.accent}" fill-opacity="0.18" stroke="${spec.accent}" stroke-opacity="0.6"/>
  <text x="96" y="${height - 166}" fill="${spec.accent}" font-family="Menlo, Consolas, monospace" font-size="24" font-weight="700" letter-spacing="4">PLACEHOLDER MOCKUP</text>
  <text x="${midX}" y="${isOg ? 310 : 340}" text-anchor="middle" fill="#f8fafc" font-family="DejaVu Sans, Arial, sans-serif" font-size="${isOg ? 58 : 54}" font-weight="700">${title}</text>
  <text x="${midX}" y="${isOg ? 376 : 408}" text-anchor="middle" fill="#cbd5e1" font-family="DejaVu Sans, Arial, sans-serif" font-size="26">${subtitle}</text>
  <text x="${midX}" y="${height - 86}" text-anchor="middle" fill="#94a3b8" font-family="Menlo, Consolas, monospace" font-size="20">Sample image — replace with an owner-approved screenshot</text>
</svg>`;
}

function buildOgSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${OG_HEIGHT}" viewBox="0 0 1200 ${OG_HEIGHT}">
  <defs>
    <pattern id="grid" width="44" height="44" patternUnits="userSpaceOnUse">
      <path d="M 44 0 L 0 0 0 44" fill="none" stroke="#22d3ee" stroke-opacity="0.14" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="1200" height="${OG_HEIGHT}" fill="#070b14"/>
  <rect width="1200" height="${OG_HEIGHT}" fill="url(#grid)"/>
  <rect x="34" y="34" width="1132" height="${OG_HEIGHT - 68}" rx="22" fill="none" stroke="#22d3ee" stroke-opacity="0.4" stroke-width="2"/>
  <text x="80" y="220" fill="#f8fafc" font-family="DejaVu Sans, Arial, sans-serif" font-size="84" font-weight="700">ADITYA.DEV</text>
  <text x="80" y="292" fill="#cbd5e1" font-family="DejaVu Sans, Arial, sans-serif" font-size="32">Portfolio · Learning Hub · Lab · Journal · Collaboration</text>
  <text x="80" y="352" fill="#22d3ee" font-family="Menlo, Consolas, monospace" font-size="24" letter-spacing="3">PLACEHOLDER MOCKUP — REPLACE BEFORE LAUNCH</text>
  <rect x="80" y="420" width="360" height="48" rx="10" fill="#22d3ee" fill-opacity="0.16" stroke="#22d3ee" stroke-opacity="0.5"/>
  <text x="102" y="452" fill="#67e8f9" font-family="Menlo, Consolas, monospace" font-size="22">npm run build · sample OG image</text>
</svg>`;
}

async function writeSvgAsWebp(svg: string, outputPath: string, width: number): Promise<void> {
  await sharp(Buffer.from(svg))
    .resize({ width })
    .webp({ quality: 82, effort: 4 })
    .toFile(outputPath);
}

async function main() {
  const root = process.cwd();
  const targets = [
    resolve(root, "public/images/projects"),
    resolve(root, "public/images/experiments"),
    resolve(root, "public/images/og"),
  ];
  await Promise.all(targets.map((dir) => mkdir(dir, { recursive: true })));

  const outputs: string[] = [];
  for (const spec of [...PROJECTS, ...EXPERIMENTS]) {
    const dir = spec.kind === "projects" ? "projects" : "experiments";
    const path = resolve(root, "public/images", dir, `${spec.slug}.webp`);
    await writeSvgAsWebp(buildPlaceholderSvg(spec, WIDTH, HEIGHT), path, WIDTH);
    outputs.push(path);
  }

  const ogPath = resolve(root, "public/images/og/placeholder-og.webp");
  await writeSvgAsWebp(buildOgSvg(), ogPath, 1200);
  outputs.push(ogPath);

  console.log(`Generated ${outputs.length} placeholder WebP images:`);
  for (const path of outputs) console.log(`  ${path.replace(`${root}/`, "")}`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Placeholder generation failed — ${message}`);
  process.exitCode = 1;
});
