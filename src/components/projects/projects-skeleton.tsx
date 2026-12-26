import { Skeleton } from "@/components/ui/skeleton";

/** Loading shell for `/projects` while URL-driven results resolve. */
export function ProjectsSkeleton({ cards = 6 }: { cards?: number }) {
  return (
    <div className="container-page pb-20 md:pb-28" role="status" aria-live="polite">
      <span className="sr-only">Loading projects…</span>
      <div aria-hidden="true" className="border-y border-border py-5">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 5 }, (_, index) => (
                <Skeleton key={index} className="h-11 w-24 rounded-pill" />
              ))}
            </div>
            <Skeleton className="h-11 w-28" />
          </div>
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <Skeleton className="h-11 flex-1" />
            <div className="hidden gap-2 md:flex">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-11 w-36" />
              ))}
            </div>
            <Skeleton className="h-11 w-24" />
          </div>
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-44" />
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-12 md:gap-6">
        {Array.from({ length: cards }, (_, index) => (
          <div
            key={index}
            aria-hidden="true"
            className="rounded-md border border-border bg-surface-1 p-2 md:col-span-6 xl:col-span-4"
          >
            <Skeleton className="aspect-[16/10] w-full rounded-sm" />
            <div className="px-2 pt-4 pb-2">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="mt-4 h-6 w-3/4" />
              <Skeleton className="mt-3 h-4 w-full" />
              <Skeleton className="mt-2 h-4 w-5/6" />
              <div className="mt-4 flex gap-1.5">
                <Skeleton className="h-5 w-16" />
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-5 w-14" />
              </div>
              <Skeleton className="mt-5 h-3 w-28" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
