import { Badge, Button, ButtonLink } from "@/components/ui";
import { formatCurrency, formatDate, formatWeight } from "@/lib/utils";
import type { Batch } from "@/types";
import { CalendarDays, MapPin, Store } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

interface HarvestCardProps {
  batch: Batch;
  action?: "details" | "order";
  onOrder?: (batch: Batch) => void;
  detailHref?: string;
}

export function HarvestCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-xs" aria-hidden="true">
      <div className="aspect-[4/3] bg-surface-hover motion-safe:animate-pulse" />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 space-y-2">
            <div className="h-3 w-24 rounded bg-surface-hover motion-safe:animate-pulse" />
            <div className="h-5 w-full rounded bg-surface-hover motion-safe:animate-pulse" />
            <div className="h-5 w-2/3 rounded bg-surface-hover motion-safe:animate-pulse" />
          </div>
          <div className="h-5 w-14 rounded bg-surface-hover motion-safe:animate-pulse" />
        </div>
        <div className="mt-4 mb-4 space-y-2.5 border-t border-border-subtle pt-4">
          <div className="h-4 w-4/5 rounded bg-surface-hover motion-safe:animate-pulse" />
          <div className="h-4 w-3/5 rounded bg-surface-hover motion-safe:animate-pulse" />
          <div className="h-4 w-2/3 rounded bg-surface-hover motion-safe:animate-pulse" />
        </div>
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-border-subtle pt-4">
          <div className="space-y-1.5">
            <div className="h-4 w-24 rounded bg-surface-hover motion-safe:animate-pulse" />
            <div className="h-3 w-32 rounded bg-surface-hover motion-safe:animate-pulse" />
          </div>
          <div className="h-9 w-24 rounded-lg bg-surface-hover motion-safe:animate-pulse" />
        </div>
      </div>
    </div>
  );
}

export function HarvestCard({ batch, action = "details", onOrder, detailHref }: HarvestCardProps) {
  const href = detailHref ?? `/harvests/${batch._id}`;
  const orderable = batch.status === "open" && batch.availableKg > 0;
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-xs">
      <Link href={href} className="relative aspect-[4/3] bg-surface-hover">
        <Image
          src={batch.imageUrl}
          alt={batch.title}
          fill
          unoptimized
          sizes="(min-width: 1024px) 340px, (min-width: 640px) 50vw, 100vw"
          className="object-cover"
        />
        <Badge variant={orderable ? "accent" : "neutral"} className="absolute left-3 top-3 bg-surface shadow-xs">
          {orderable ? "Open" : "Unavailable"}
        </Badge>
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              {batch.cropName} · {batch.category}
            </p>
            <h3 className="mt-1 line-clamp-2 text-lg font-semibold leading-snug text-text-main">
              <Link href={href} className="hover:underline">{batch.title}</Link>
            </h3>
          </div>
          <p className="shrink-0 text-right text-base font-semibold text-primary">
            {formatCurrency(batch.pricePerKg)}
            <span className="block text-xs font-normal text-text-muted">per kg</span>
          </p>
        </div>
        <dl className="mt-4 mb-4 space-y-2 border-t border-border-subtle pt-4 text-sm text-text-muted">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <dt className="sr-only">District</dt>
            <dd>{batch.district} · {batch.farmName}</dd>
          </div>
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <dt className="sr-only">Harvest date</dt>
            <dd>Harvest: {formatDate(batch.harvestDate)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Store className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <dt className="sr-only">Operator</dt>
            <dd>Operator: {batch.operatorName}</dd>
          </div>
        </dl>
        <div className="mt-auto flex items-center justify-between border-t border-border-subtle pt-4 text-sm">
          <span>
            Available: <strong className="text-text-main">{formatWeight(batch.availableKg)}</strong>
            <span className="block text-xs text-text-muted">
              Min {batch.minOrderKg} kg · Delivery {formatCurrency(batch.deliveryCharge)}
            </span>
          </span>
          {action === "order" ? (
            <Button variant="primary" size="sm" disabled={!orderable} onClick={() => onOrder?.(batch)}>
              {orderable ? "Pre-order" : "Unavailable"}
            </Button>
          ) : (
            <ButtonLink href={href} variant="primary" size="sm">
              View Details
            </ButtonLink>
          )}
        </div>
      </div>
    </article>
  );
}
