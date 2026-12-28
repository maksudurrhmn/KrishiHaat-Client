"use client";

import { useAdminBatches } from "@/components/features/dashboard/admin-data";
import { Badge, Button } from "@/components/ui";
import {
  formatCurrency,
  formatDate,
  formatWeight,
  getErrorMessage,
} from "@/lib/utils";
import type { BatchStatus } from "@/types";
import { AlertCircle, RefreshCw, Search } from "lucide-react";
import { useMemo, useState } from "react";

export default function AdminBatchesPage() {
  const batchesQuery = useAdminBatches();
  const batches = useMemo(() => batchesQuery.data ?? [], [batchesQuery.data]);
  const [batchSearch, setBatchSearch] = useState("");
  const [batchStatus, setBatchStatus] = useState<"all" | BatchStatus>("all");

  // ponytail: search/status filter runs over the loaded batch list; add server
  // query params if admin batch monitoring grows beyond a single page.
  const visibleBatches = useMemo(() => {
    const query = batchSearch.trim().toLowerCase();

    return batches.filter((batch) => {
      if (batchStatus !== "all" && batch.status !== batchStatus) return false;
      if (!query) return true;

      return [
        batch.cropName,
        batch.title,
        batch.operatorName,
        batch.farmName,
        batch.district,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [batches, batchSearch, batchStatus]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-main">
            All Harvest Batches
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Read-only monitoring across all operators.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          isLoading={batchesQuery.isFetching}
          onClick={() => void batchesQuery.refetch()}
          leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
        >
          Refresh
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="flex-1 text-sm font-medium text-text-main">
          <span className="sr-only">Search batches</span>
          <span className="relative block">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={batchSearch}
              onChange={(event) => setBatchSearch(event.target.value)}
              placeholder="Search crop, title, operator, farm, or district"
              className="w-full rounded-lg border border-border-subtle bg-surface py-2.5 pl-9 pr-3.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
            />
          </span>
        </label>
        <label className="text-sm font-medium text-text-main">
          <span className="sr-only">Filter by batch status</span>
          <select
            value={batchStatus}
            onChange={(event) =>
              setBatchStatus(event.target.value as "all" | BatchStatus)
            }
            className="w-full rounded-lg border border-border-subtle bg-surface px-3.5 py-2.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary sm:w-48"
          >
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="dispatched">Dispatched</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </label>
      </div>

      {batchesQuery.isLoading ? (
        <p className="py-10 text-center text-sm text-text-muted" role="status">
          Loading batches...
        </p>
      ) : batchesQuery.error ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-sm text-destructive">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
          <p>{getErrorMessage(batchesQuery.error)}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void batchesQuery.refetch()}
          >
            Retry
          </Button>
        </div>
      ) : visibleBatches.length === 0 ? (
        <div className="rounded-xl border border-border-subtle bg-surface py-12 text-center text-sm text-text-muted">
          {batches.length === 0
            ? "No harvest batches yet."
            : "No batches match your search or filter."}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border-subtle bg-surface">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead>
              <tr className="border-b border-border-subtle text-xs uppercase tracking-wider text-text-muted">
                <th className="p-4 font-medium">Crop / Batch</th>
                <th className="p-4 font-medium">Operator</th>
                <th className="p-4 font-medium">District</th>
                <th className="p-4 font-medium">Quantity</th>
                <th className="p-4 font-medium">Price / kg</th>
                <th className="p-4 font-medium">Harvest Date</th>
                <th className="p-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {visibleBatches.map((batch) => (
                <tr key={batch._id}>
                  <td className="p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                      {batch.cropName}
                    </p>
                    <p className="font-medium">{batch.title}</p>
                  </td>
                  <td className="p-4">
                    <p className="font-medium">{batch.operatorName}</p>
                    <p className="text-xs text-text-muted">{batch.farmName}</p>
                  </td>
                  <td className="p-4 text-xs">{batch.district}</td>
                  <td className="p-4 text-xs">
                    {formatWeight(batch.availableKg)} /{" "}
                    {formatWeight(batch.totalKg)}
                  </td>
                  <td className="p-4 font-medium">
                    {formatCurrency(batch.pricePerKg)}
                  </td>
                  <td className="p-4 text-xs">
                    {formatDate(batch.harvestDate)}
                  </td>
                  <td className="p-4">
                    <Badge
                      variant={
                        batch.status === "open"
                          ? "accent"
                          : batch.status === "cancelled"
                            ? "destructive"
                            : "primary"
                      }
                    >
                      {batch.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
