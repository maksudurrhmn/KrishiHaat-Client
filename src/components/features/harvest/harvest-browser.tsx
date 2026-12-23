"use client";

import { HarvestCard } from "@/components/features/harvest/harvest-card";
import { Button } from "@/components/ui";
import { ApiClientError, apiClient } from "@/lib/api/client";
import type { Batch } from "@/types";
import { AlertCircle, RefreshCw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const getErrorMessage = (error: unknown): string =>
  error instanceof ApiClientError || error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";

export function HarvestBrowser({ initialBatches, limit }: { initialBatches?: Batch[]; limit?: number }) {
  const [batches, setBatches] = useState<Batch[]>(initialBatches ?? []);
  const [loading, setLoading] = useState(!initialBatches);
  const [error, setError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (initialBatches) return;
    let active = true;
    apiClient
      .get<Batch[]>("/api/batches")
      .then((res) => {
        if (!active) return;
        setBatches(Array.isArray(res.data) ? res.data : []);
        setError(null);
      })
      .catch((e: unknown) => {
        if (!active) return;
        setError(getErrorMessage(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialBatches, tick]);

  const load = () => {
    setLoading(true);
    setError(null);
    setTick((n) => n + 1);
  };

  const categories = useMemo(() => Array.from(new Set(batches.map((b) => b.category))).sort(), [batches]);
  const districts = useMemo(() => Array.from(new Set(batches.map((b) => b.district))).sort(), [batches]);
  const visibleBatches = useMemo(() => {
    const filtered = batches.filter(
      (b) =>
        (categoryFilter === "all" || b.category === categoryFilter) &&
        (districtFilter === "all" || b.district === districtFilter),
    );
    return typeof limit === "number" ? filtered.slice(0, limit) : filtered;
  }, [batches, categoryFilter, districtFilter, limit]);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="flex-1 text-xs font-medium text-text-muted">
          Category
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="mt-1 w-full rounded-lg border border-border-subtle bg-background px-3 py-2 text-sm text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="flex-1 text-xs font-medium text-text-muted">
          District
          <select
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            className="mt-1 w-full rounded-lg border border-border-subtle bg-background px-3 py-2 text-sm text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
          >
            <option value="all">All districts</option>
            {districts.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </label>
        <div className="flex items-end">
          <Button variant="outline" size="sm" isLoading={loading} onClick={load} leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}>
            Refresh
          </Button>
        </div>
      </div>

      {loading && <p className="mt-8 text-center text-sm text-text-muted" role="status">Loading harvest batches...</p>}
      {!loading && error && (
        <div className="mt-8 flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center text-sm text-destructive">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
          <p>{error}</p>
          <Button variant="outline" size="sm" onClick={load}>Retry</Button>
        </div>
      )}
      {!loading && !error && visibleBatches.length === 0 && (
        <p className="mt-8 rounded-xl border border-border-subtle bg-background p-8 text-center text-sm text-text-muted">
          {batches.length === 0 ? "No open harvest batches are available right now." : "No harvests match the selected filters."}
        </p>
      )}
      {!loading && !error && visibleBatches.length > 0 && (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visibleBatches.map((batch) => (
            <HarvestCard key={batch._id} batch={batch} />
          ))}
        </div>
      )}
    </div>
  );
}
