"use client";

import {
  HarvestCard,
  HarvestCardSkeleton,
} from "@/components/features/harvest/harvest-card";
import { Button, ButtonLink, Container, SectionHeading } from "@/components/ui";
import { apiClient } from "@/lib/api/client";
import type { Batch } from "@/types";
import { AlertCircle, ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";

export function FeaturedHarvests() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    apiClient
      .get<Batch[]>("/api/batches")
      .then((res) => {
        if (!active) return;
        const open = Array.isArray(res.data)
          ? res.data.filter((b) => b.status === "open" && b.availableKg > 0).slice(0, 6)
          : [];
        setBatches(open);
        setError(null);
      })
      .catch((e: unknown) => {
        if (!active) return;
        setError(e instanceof Error ? e.message : "Could not load harvests.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tick]);

  const retry = () => {
    setLoading(true);
    setError(null);
    setTick((n) => n + 1);
  };

  return (
    <section id="harvests" className="scroll-mt-24 bg-surface py-20 sm:py-24">
      <Container>
        <SectionHeading
          align="center"
          eyebrow="Featured Harvests"
          title="Fresh batches from the field"
          description="Real harvest batches from verified farm operators. Browse what's available now and pre-order direct."
        />

        {loading && (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Loading featured harvests">
            {Array.from({ length: 6 }, (_, i) => (
              <HarvestCardSkeleton key={i} />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="mx-auto mt-12 flex max-w-md flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center text-sm text-destructive">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
            <p>{error}</p>
            <Button variant="outline" size="sm" onClick={retry}>
              Retry
            </Button>
          </div>
        )}

        {!loading && !error && batches.length === 0 && (
          <p className="mx-auto mt-12 max-w-md rounded-xl border border-border-subtle bg-background p-8 text-center text-sm text-text-muted">
            No open harvest batches are available right now. Check back soon.
          </p>
        )}

        {!loading && !error && batches.length > 0 && (
          <div className="kh-reveal-grid mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {batches.map((batch) => (
              <HarvestCard key={batch._id} batch={batch} />
            ))}
          </div>
        )}

        <div className="mt-12 flex justify-center">
          <ButtonLink
            href="/harvests"
            variant="outline"
            size="lg"
            leftIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
          >
            Explore Harvest
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
