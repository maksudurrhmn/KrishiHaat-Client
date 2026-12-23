"use client";

import { HarvestOrderDialog } from "@/components/features/harvest/harvest-order-dialog";
import { Badge, Button, ButtonLink } from "@/components/ui";
import { ApiClientError, apiClient } from "@/lib/api/client";
import { formatCurrency, formatDate, formatWeight } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import type { Batch } from "@/types";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  MapPin,
  Store,
  Truck,
} from "lucide-react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

const getErrorMessage = (e: unknown) =>
  e instanceof ApiClientError || e instanceof Error
    ? e.message
    : "Something went wrong.";

export function HarvestDetail({ batchId }: { batchId: string }) {
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [batch, setBatch] = useState<Batch | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [now] = useState(() => Date.now());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiClient.get<Batch>(`/api/batches/${batchId}`);
        if (!cancelled) setBatch(res.data ?? null);
      } catch (e) {
        if (!cancelled) setError(getErrorMessage(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [batchId]);

  const wantsOrder = searchParams.get("order") === "1";
  const canOpen =
    wantsOrder &&
    !!batch &&
    batch.status === "open" &&
    batch.availableKg > 0 &&
    new Date(batch.harvestDate).getTime() > now;

  const startOrder = () => {
    if (!batch) return;
    const next = `/harvests/${batch._id}?order=1`;
    if (!isAuthenticated) {
      router.push(`/login?callbackURL=${encodeURIComponent(next)}`);
      return;
    }
    if (user?.role !== "user") {
      setError("Only buyer accounts can place pre-orders.");
      return;
    }
    router.replace(`/harvests/${batch._id}?order=1`);
  };

  if (loading)
    return (
      <p className="text-sm text-text-muted" role="status">
        Loading harvest details...
      </p>
    );
  if (error && !batch) {
    return (
      <div className="max-w-xl rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-sm text-destructive">
        <div className="flex items-start gap-2">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{error || "Harvest not found."}</p>
        </div>
        <div className="mt-4 flex gap-2">
          <ButtonLink href="/harvests" variant="outline" size="sm">
            Back to marketplace
          </ButtonLink>
        </div>
      </div>
    );
  }
  if (!batch) return null;

  const orderable =
    batch.status === "open" &&
    batch.availableKg > 0 &&
    (now === 0 || new Date(batch.harvestDate).getTime() > now);

  return (
    <div>
      <ButtonLink
        href="/harvests"
        variant="ghost"
        size="sm"
        leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
        className="mb-4"
      >
        Back to harvests
      </ButtonLink>
      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-border-subtle bg-surface-hover">
          <Image
            src={batch.imageUrl}
            alt={batch.title}
            fill
            unoptimized
            sizes="(min-width: 1024px) 60vw, 100vw"
            className="object-cover"
          />
          <Badge
            variant={orderable ? "accent" : "neutral"}
            className="absolute left-4 top-4 bg-surface shadow-xs"
          >
            {orderable ? "Open for pre-order" : `Unavailable (${batch.status})`}
          </Badge>
        </div>
        <div className="rounded-2xl border border-border-subtle bg-surface p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
            {batch.cropName} · {batch.category}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-text-main">
            {batch.title}
          </h1>
          <p className="mt-4 text-sm leading-7 text-text-muted">
            {batch.description}
          </p>
          <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
            <div className="rounded-xl bg-background p-4">
              <dt className="text-xs text-text-muted">Price per kg</dt>
              <dd className="mt-1 text-lg font-semibold text-primary">
                {formatCurrency(batch.pricePerKg)}
              </dd>
            </div>
            <div className="rounded-xl bg-background p-4">
              <dt className="text-xs text-text-muted">Available quantity</dt>
              <dd className="mt-1 font-semibold text-text-main">
                {formatWeight(batch.availableKg)}
              </dd>
            </div>
            <div className="rounded-xl bg-background p-4">
              <dt className="text-xs text-text-muted">Minimum order</dt>
              <dd className="mt-1 font-medium text-text-main">
                {batch.minOrderKg} kg
              </dd>
            </div>
            <div className="rounded-xl bg-background p-4">
              <dt className="text-xs text-text-muted">Delivery charge / kg</dt>
              <dd className="mt-1 font-medium text-text-main">
                {formatCurrency(batch.deliveryCharge)}
              </dd>
            </div>
          </dl>
          <dl className="mt-6 space-y-3 border-t border-border-subtle pt-5 text-sm text-text-muted">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-accent" aria-hidden="true" />
              <dt className="sr-only">District</dt>
              <dd>{batch.district}</dd>
            </div>
            <div className="flex items-center gap-2">
              <CalendarDays
                className="h-4 w-4 text-accent"
                aria-hidden="true"
              />
              <dt className="sr-only">Harvest date</dt>
              <dd>Harvest date: {formatDate(batch.harvestDate)}</dd>
            </div>
            <div className="flex items-center gap-2">
              <Store className="h-4 w-4 text-accent" aria-hidden="true" />
              <dt className="sr-only">Farm</dt>
              <dd>{batch.farmName}</dd>
            </div>
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-accent" aria-hidden="true" />
              <dt className="sr-only">Operator</dt>
              <dd>Operator: {batch.operatorName}</dd>
            </div>
          </dl>
          {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              variant="primary"
              size="lg"
              onClick={startOrder}
              disabled={!orderable}
            >
              {orderable ? "Pre-order This Harvest" : "Not Available"}
            </Button>
            {!isAuthenticated && orderable && (
              <p className="self-center text-xs text-text-muted">
                You&apos;ll be asked to log in as a buyer.
              </p>
            )}
          </div>
        </div>
      </div>
      {canOpen && isAuthenticated && user?.role === "user" && (
        <HarvestOrderDialog
          batch={batch}
          onClose={() => router.replace(`/harvests/${batch._id}`)}
        />
      )}
    </div>
  );
}
