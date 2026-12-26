import Image from "next/image";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ImageRefDTO } from "@/types/common";

export interface SmartImageProps {
  image: ImageRefDTO | null | undefined;
  /** Required fallback alt when the image reference is missing. */
  fallbackAlt: string;
  className?: string;
  imageClassName?: string;
  sizes?: string;
  priority?: boolean;
  /** CSS aspect-ratio utility for the frame. */
  aspectClassName?: string;
  fill?: boolean;
  width?: number;
  height?: number;
}

/**
 * Image boundary for owner-uploaded and placeholder assets.
 * - Missing URL renders an honest neutral frame (never a broken image).
 * - Placeholder mockups keep their `Placeholder mockup` label in HTML.
 * - Next Image handles responsive sizing and lazy loading.
 */
export function SmartImage({
  image,
  fallbackAlt,
  className,
  imageClassName,
  sizes = "(min-width: 1280px) 60vw, (min-width: 768px) 92vw, 100vw",
  priority = false,
  aspectClassName = "aspect-[16/10]",
  fill = true,
  width,
  height,
}: SmartImageProps) {
  const isPlaceholder = image?.isPlaceholder === true;
  const alt = image?.alt?.trim()
    ? isPlaceholder
      ? image.alt
      : image.alt
    : isPlaceholder
      ? `Placeholder mockup for ${fallbackAlt}`
      : fallbackAlt;

  if (!image?.url) {
    return (
      <div
        role="img"
        aria-label={`Image not available for ${fallbackAlt}`}
        className={cn(
          "relative flex w-full items-center justify-center overflow-hidden rounded-sm border border-dashed border-border-strong bg-surface-2 text-text-faint",
          !fill && aspectClassName,
          className,
        )}
      >
        <ImageOff aria-hidden="true" className="size-8" strokeWidth={1.3} />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-surface-2",
        fill ? cn("w-full", aspectClassName) : null,
        className,
      )}
    >
      <Image
        src={image.url}
        alt={alt}
        {...(fill
          ? { fill: true, sizes }
          : {
              width: width ?? image.width ?? 1200,
              height: height ?? image.height ?? 750,
              sizes,
            })}
        priority={priority}
        className={cn("object-cover", imageClassName)}
      />
    </div>
  );
}
