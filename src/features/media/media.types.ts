import type { MediaSourceMime } from "@/models/media-asset";

export type MediaMimeType = "image/webp";

export interface MediaAssetDTO {
  id: string;
  url: string;
  kind: "image";
  mimeType: MediaMimeType;
  sourceMime: MediaSourceMime;
  size: number;
  width: number;
  height: number;
  alt: string | null;
  originalName: string | null;
  uploadedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface MediaAssetFileDTO {
  buffer: Buffer;
  mimeType: MediaMimeType;
  size: number;
  width: number;
  height: number;
  createdAt: string;
  updatedAt: string;
}

export interface MediaReferenceUsage {
  total: number;
  counts: Record<string, number>;
}
