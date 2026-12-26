import type { GalleryImageDTO, ImageRefDTO, SeoDTO } from "@/types/common";

interface ImageRefLike {
  url: string;
  alt: string;
  isPlaceholder?: boolean | null;
  width?: number | null;
  height?: number | null;
  caption?: string | null;
}

/** Map a stored ImageRef subdocument to a serializable DTO. */
export function toImageRefDTO(image: ImageRefLike | null | undefined): ImageRefDTO | null {
  if (!image) return null;
  const dto: ImageRefDTO = {
    url: image.url,
    alt: image.alt,
    isPlaceholder: image.isPlaceholder === true,
  };
  if (typeof image.width === "number") dto.width = image.width;
  if (typeof image.height === "number") dto.height = image.height;
  return dto;
}

/** Map a stored gallery image (ImageRef + optional caption). */
export function toGalleryImageDTO(image: ImageRefLike | null | undefined): GalleryImageDTO | null {
  const base = toImageRefDTO(image);
  if (!base || !image) return null;
  return image.caption ? { ...base, caption: image.caption } : base;
}

interface SeoLike {
  title?: string | null;
  description?: string | null;
  ogImageUrl?: string | null;
  noIndex?: boolean | null;
}

/**
 * Map stored SEO overrides. Sample content always resolves to `noIndex: true`
 * even if the editor forgot to set it (sample content policy).
 */
export function toSeoDTO(
  seo: SeoLike | null | undefined,
  options: { isSample?: boolean } = {},
): SeoDTO {
  const dto: SeoDTO = {
    noIndex: Boolean(seo?.noIndex) || options.isSample === true,
  };
  if (seo?.title) dto.title = seo.title;
  if (seo?.description) dto.description = seo.description;
  if (seo?.ogImageUrl) dto.ogImageUrl = seo.ogImageUrl;
  return dto;
}

/** Ensure a string list from lean documents is a fresh array of strings. */
export function toStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}
