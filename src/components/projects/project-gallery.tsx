"use client";

import { useCallback, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import type { GalleryImageDTO } from "@/types/common";
import { cn } from "@/lib/utils";
import { SmartImage } from "@/components/shared/smart-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export interface ProjectGalleryProps {
  images: GalleryImageDTO[];
  /** Used in dialog labels when an image has no alt. */
  projectTitle: string;
}

function altFor(image: GalleryImageDTO, projectTitle: string, index: number): string {
  return image.alt.trim() || `${projectTitle} — gallery image ${index + 1}`;
}

/**
 * Honest project screenshot gallery. Empty galleries are not rendered by the
 * caller. Every image keeps its placeholder/sample label, and the lightbox is
 * a Radix Dialog (focus trap + Escape + focus restore) with arrow-key navigation.
 */
export function ProjectGallery({ images, projectTitle }: ProjectGalleryProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const triggerRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const active = activeIndex !== null ? images[activeIndex] : null;
  const count = images.length;

  const step = useCallback(
    (direction: 1 | -1) => {
      setActiveIndex((current) => {
        if (current === null || count === 0) return current;
        return (current + direction + count) % count;
      });
    },
    [count],
  );

  if (count === 0) return null;

  return (
    <>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {images.map((image, index) => {
          const alt = altFor(image, projectTitle, index);
          return (
            <li key={`${image.url}-${index}`} className="min-w-0">
              <button
                type="button"
                ref={(el) => {
                  triggerRefs.current[index] = el;
                }}
                onClick={() => setActiveIndex(index)}
                className={cn(
                  "group relative block w-full overflow-hidden rounded-sm border border-border bg-surface-1 text-left",
                  "transition-[border-color,box-shadow] duration-[var(--dur-fast)] ease-[var(--ease-snap-cubic)]",
                  "hover:border-border-strong focus-visible:border-accent-line",
                )}
              >
                <span className="sr-only">
                  Open image {index + 1} of {count}:{" "}
                </span>
                <div className="relative">
                  <SmartImage image={image} fallbackAlt={alt} aspectClassName="aspect-[16/10]" />
                  <div className="pointer-events-none absolute inset-0 z-10 flex flex-wrap items-start justify-between gap-2 p-2.5">
                    <span className="inline-flex h-6 items-center rounded-xs border border-border-strong bg-bg/80 px-2 font-mono text-[0.625rem] leading-none font-semibold tracking-[0.08em] text-text uppercase backdrop-blur-sm">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {image.isPlaceholder ? (
                      <Badge variant="placeholder" className="h-6 bg-bg/85 backdrop-blur-sm">
                        Placeholder mockup
                      </Badge>
                    ) : null}
                  </div>
                  <span
                    aria-hidden="true"
                    className="absolute right-2.5 bottom-2.5 z-10 inline-flex size-8 items-center justify-center rounded-full border border-border-strong bg-bg/85 text-text-secondary backdrop-blur-sm transition-colors group-hover:text-accent-text"
                  >
                    <Expand className="size-3.5" />
                  </span>
                </div>
                {image.caption ? (
                  <p className="border-t border-border px-3 py-2.5 text-xs leading-relaxed text-text-secondary">
                    {image.caption}
                  </p>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>

      <Dialog
        open={active !== null}
        onOpenChange={(open) => {
          if (!open) setActiveIndex(null);
        }}
      >
        <DialogContent
          className="w-[min(66rem,calc(100vw-2rem))] p-4 sm:p-6"
          onCloseAutoFocus={(event) => {
            // No Radix Trigger is used, so restore focus to the thumbnail.
            event.preventDefault();
            triggerRefs.current[activeIndex ?? 0]?.focus();
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") {
              event.preventDefault();
              step(1);
            } else if (event.key === "ArrowLeft") {
              event.preventDefault();
              step(-1);
            }
          }}
        >
          <DialogTitle className="sr-only">{projectTitle} — image gallery lightbox</DialogTitle>
          <DialogDescription className="sr-only">
            Image {(activeIndex ?? 0) + 1} of {count}. Use the left and right arrow keys to move
            between images, and Escape to close.
          </DialogDescription>

          {active ? (
            <div>
              <div className="relative overflow-hidden rounded-sm border border-border bg-surface-2">
                <SmartImage
                  image={active}
                  fallbackAlt={projectTitle}
                  aspectClassName="aspect-[16/10]"
                  priority
                />
                <div className="pointer-events-none absolute inset-0 z-10 flex items-start justify-between gap-2 p-3">
                  <span className="inline-flex h-6 items-center rounded-xs border border-border-strong bg-bg/85 px-2 font-mono text-[0.625rem] leading-none font-semibold tracking-[0.08em] text-text uppercase backdrop-blur-sm">
                    {String((activeIndex ?? 0) + 1).padStart(2, "0")} /{" "}
                    {String(count).padStart(2, "0")}
                  </span>
                  {active.isPlaceholder ? (
                    <Badge variant="placeholder" className="h-6 bg-bg/85 backdrop-blur-sm">
                      Placeholder mockup
                    </Badge>
                  ) : null}
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="max-w-[60ch] text-sm leading-relaxed text-text-secondary">
                  {active.caption || altFor(active, projectTitle, activeIndex ?? 0)}
                </p>
                {count > 1 ? (
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => step(-1)}
                      aria-label="Previous image"
                    >
                      <ChevronLeft aria-hidden="true" className="size-4" />
                      Previous
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => step(1)}
                      aria-label="Next image"
                    >
                      Next
                      <ChevronRight aria-hidden="true" className="size-4" />
                    </Button>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
