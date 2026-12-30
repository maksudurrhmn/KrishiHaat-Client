import { Skeleton } from "@/components/ui";

export function HarvestDetailSkeleton() {
  return (
    <div aria-hidden="true">
      <Skeleton className="mb-4 h-8 w-32 rounded-md" />

      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <Skeleton className="aspect-[4/3] w-full rounded-2xl border border-border-subtle" />

        <div className="rounded-2xl border border-border-subtle bg-surface p-6 sm:p-8">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="mt-3 h-8 w-2/3" />

          <div className="mt-4 space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="rounded-xl bg-background p-4">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="mt-2 h-5 w-24" />
              </div>
            ))}
          </div>

          <div className="mt-6 space-y-3 border-t border-border-subtle pt-5">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex items-center gap-2">
                <Skeleton className="h-4 w-4 shrink-0" />
                <Skeleton className="h-4 w-40 max-w-full" />
              </div>
            ))}
          </div>

          <Skeleton className="mt-6 h-11 w-48 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
