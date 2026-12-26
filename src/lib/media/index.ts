import "server-only";
import sharp from "sharp";
import { isValidObjectIdHex } from "@/lib/validation/rules";

/** Media pipeline limits from docs/SITE_ARCHITECTURE.md §8.4 and DATABASE_SCHEMA §9.1. */

export const MEDIA_MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MEDIA_MAX_PROCESSED_BYTES = 2 * 1024 * 1024;
export const MEDIA_MAX_INPUT_PIXELS = 40_000_000;
export const MEDIA_MAX_DIMENSION = 1600;
export const MEDIA_WEBP_QUALITY = 82;
export const MEDIA_WEBP_EFFORT = 4;

export const ALLOWED_SOURCE_MIMES = ["image/jpeg", "image/png", "image/webp"] as const;
export type AllowedSourceMime = (typeof ALLOWED_SOURCE_MIMES)[number];

export type MediaErrorCode =
  | "UPLOAD_TOO_LARGE"
  | "UNSUPPORTED_TYPE"
  | "INVALID_IMAGE"
  | "ANIMATED_NOT_SUPPORTED"
  | "OUTPUT_TOO_LARGE";

export class MediaProcessingError extends Error {
  readonly code: MediaErrorCode;

  constructor(code: MediaErrorCode, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "MediaProcessingError";
    this.code = code;
  }
}

export interface DetectedImageMime {
  mime: AllowedSourceMime;
  format: "jpeg" | "png" | "webp";
}

/**
 * Detect allowed image types by magic bytes only — never trust filename or
 * claimed MIME. SVG, GIF, PDF, HEIC, and everything else return `null`.
 */
export function detectImageMime(buffer: Buffer): DetectedImageMime | null {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: "image/jpeg", format: "jpeg" };
  }

  const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (pngSignature.every((byte, index) => buffer[index] === byte)) {
    return { mime: "image/png", format: "png" };
  }

  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mime: "image/webp", format: "webp" };
  }

  return null;
}

export interface ProcessImageOptions {
  maxDimension?: number;
  quality?: number;
  effort?: number;
  maxInputBytes?: number;
  /** Override for boundary tests; defaults to the 2 MB storage cap. */
  maxProcessedBytes?: number;
}

export interface ProcessedImage {
  buffer: Buffer;
  mimeType: "image/webp";
  sourceMime: AllowedSourceMime;
  size: number;
  width: number;
  height: number;
}

/**
 * Validate and re-encode an uploaded image to WebP.
 * Order: size cap → magic bytes → sharp decode (auto-orient, pixel limit) →
 * resize inside max dimensions → WebP encode → processed size cap.
 */
export async function processImage(
  input: Buffer,
  options: ProcessImageOptions = {},
): Promise<ProcessedImage> {
  const maxDimension = options.maxDimension ?? MEDIA_MAX_DIMENSION;
  const quality = options.quality ?? MEDIA_WEBP_QUALITY;
  const effort = options.effort ?? MEDIA_WEBP_EFFORT;
  const maxInputBytes = options.maxInputBytes ?? MEDIA_MAX_UPLOAD_BYTES;
  const maxProcessedBytes = options.maxProcessedBytes ?? MEDIA_MAX_PROCESSED_BYTES;

  if (!Buffer.isBuffer(input) || input.length === 0) {
    throw new MediaProcessingError("INVALID_IMAGE", "The uploaded file is empty.");
  }
  if (input.length > maxInputBytes) {
    throw new MediaProcessingError(
      "UPLOAD_TOO_LARGE",
      `Uploads must be ${Math.round(maxInputBytes / (1024 * 1024))} MB or smaller.`,
    );
  }

  const detected = detectImageMime(input);
  if (!detected) {
    throw new MediaProcessingError(
      "UNSUPPORTED_TYPE",
      "Only JPEG, PNG, and WebP images are supported.",
    );
  }

  try {
    const metadata = await sharp(input, {
      failOn: "error",
      limitInputPixels: MEDIA_MAX_INPUT_PIXELS,
      animated: false,
    }).metadata();

    if (metadata.format !== detected.format) {
      throw new MediaProcessingError(
        "UNSUPPORTED_TYPE",
        "Image content does not match a supported format.",
      );
    }
    if ((metadata.pages ?? 1) > 1) {
      throw new MediaProcessingError(
        "ANIMATED_NOT_SUPPORTED",
        "Animated images are not supported.",
      );
    }

    const { data, info } = await sharp(input, {
      failOn: "error",
      limitInputPixels: MEDIA_MAX_INPUT_PIXELS,
      animated: false,
    })
      .rotate()
      .resize({
        width: maxDimension,
        height: maxDimension,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality, effort })
      .toBuffer({ resolveWithObject: true });

    if (info.size > maxProcessedBytes) {
      throw new MediaProcessingError(
        "OUTPUT_TOO_LARGE",
        "The processed image exceeds the 2 MB storage limit.",
      );
    }

    return {
      buffer: data,
      mimeType: "image/webp",
      sourceMime: detected.mime,
      size: info.size,
      width: info.width,
      height: info.height,
    };
  } catch (error) {
    if (error instanceof MediaProcessingError) throw error;
    throw new MediaProcessingError("INVALID_IMAGE", "The image could not be decoded.", {
      cause: error,
    });
  }
}

/** Display-only filename metadata; never used for filesystem paths. */
export function sanitizeOriginalName(name: string | null | undefined): string | null {
  if (!name) return null;
  const base = name.split(/[\\/]/).pop() ?? "";
  const cleaned = base
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
  return cleaned.length > 0 ? cleaned : null;
}

/** Canonical public URL for a stored media asset. */
export function buildMediaUrl(id: string): string {
  return `/api/media/${id}`;
}

/** Extract a media asset id from `/api/media/<id>` (ignores query string). */
export function extractMediaAssetId(url: string): string | null {
  const match = url.match(/^\/api\/media\/([0-9a-fA-F]{24})(?:[?#].*)?$/);
  if (!match) return null;
  return isValidObjectIdHex(match[1]) ? match[1].toLowerCase() : null;
}
