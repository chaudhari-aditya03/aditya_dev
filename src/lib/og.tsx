import { ImageResponse } from "next/og";

export const OG_IMAGE_SIZE = { width: 1200, height: 630 };

export interface OgCardInput {
  /** Small top-right label, e.g. "CASE STUDY". */
  kicker: string;
  /** Accent line above the title, e.g. "Full-stack · In progress". */
  eyebrow: string;
  title: string;
  description?: string | null;
  /** Optional bottom-right mono note, e.g. "Sample case study". */
  footer?: string | null;
  /** Accent color job: lime for portfolio/work, cyan for data. */
  tone?: "lime" | "cyan";
}

function clampText(value: string, max: number): string {
  const normalized = value.replace(/\s+/g, " ").trim();
  if (normalized.length <= max) return normalized;
  return `${normalized.slice(0, max - 1).trimEnd()}…`;
}

/**
 * Branded Open Graph card built with Satori through `next/og`. Uses only
 * built-in fonts and inline styles so it renders offline during `next build`.
 */
export function renderOgCard(input: OgCardInput): ImageResponse {
  const accent = input.tone === "cyan" ? "#5ee1ee" : "#c4f55a";
  const title = clampText(input.title, 90);
  const description = input.description ? clampText(input.description, 170) : null;
  const footer = input.footer ? clampText(input.footer, 60) : null;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: "#090b0a",
        padding: "68px 80px",
        color: "#f3f5ec",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontSize: 22,
          letterSpacing: 4,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", color: accent }}>
          <div
            style={{
              display: "flex",
              width: 44,
              height: 4,
              backgroundColor: accent,
              marginRight: 18,
            }}
          />
          <div style={{ display: "flex" }}>ADITYA.DEV / WORKSPACE</div>
        </div>
        <div style={{ display: "flex", color: "#8a9487" }}>{input.kicker}</div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", maxWidth: 1000 }}>
        <div
          style={{
            display: "flex",
            fontSize: 24,
            letterSpacing: 3,
            color: accent,
            marginBottom: 18,
          }}
        >
          {clampText(input.eyebrow, 80)}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: title.length > 48 ? 58 : 72,
            fontWeight: 700,
            lineHeight: 1.08,
            color: "#f3f5ec",
          }}
        >
          {title}
        </div>
        {description ? (
          <div
            style={{
              display: "flex",
              fontSize: 27,
              lineHeight: 1.42,
              color: "#b3bcad",
              marginTop: 24,
            }}
          >
            {description}
          </div>
        ) : null}
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: "1px solid rgba(243, 245, 236, 0.18)",
          paddingTop: 24,
          fontSize: 22,
          letterSpacing: 2,
          color: "#8a9487",
        }}
      >
        <div style={{ display: "flex" }}>Aditya Bapusaheb Chaudhari</div>
        <div style={{ display: "flex", color: footer ? "#f3c562" : "#8a9487" }}>
          {footer ?? "Full-stack software developer"}
        </div>
      </div>
    </div>,
    OG_IMAGE_SIZE,
  );
}
