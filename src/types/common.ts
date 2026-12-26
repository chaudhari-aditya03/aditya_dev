/** Shared serializable contracts used by DTOs and API responses. */

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ImageRefDTO {
  url: string;
  alt: string;
  isPlaceholder: boolean;
  width?: number;
  height?: number;
}

export interface GalleryImageDTO extends ImageRefDTO {
  caption?: string;
}

export interface SeoDTO {
  title?: string;
  description?: string;
  ogImageUrl?: string;
  noIndex: boolean;
}

/** Result of resolving a routable slug (current, previously used, or missing). */
export type SlugResolution<T> =
  { status: "found"; data: T } | { status: "redirect"; toSlug: string } | { status: "not_found" };
