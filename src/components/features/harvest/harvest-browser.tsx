"use client";

import {
  HarvestCard,
  HarvestCardSkeleton,
} from "@/components/features/harvest/harvest-card";
import { Button } from "@/components/ui";
import { apiClient } from "@/lib/api/client";
import { getErrorMessage } from "@/lib/utils";
import type { Batch } from "@/types";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const PAGE_SIZE = 6;

type SortOption = "default" | "price-asc" | "price-desc";

const SELECT_CLASS =
  "mt-1 w-full rounded-lg border border-border-subtle bg-background px-3 py-2 text-sm text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary";

export function HarvestBrowser({
  initialBatches,
  limit,
}: {
  initialBatches?: Batch[];
  limit?: number;
}) {
  const [batches, setBatches] = useState<Batch[]>(initialBatches ?? []);
  const [loading, setLoading] = useState(!initialBatches);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [sortBy, setSortBy] = useState<SortOption>("default");
  const [currentPage, setCurrentPage] = useState(1);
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

  const categories = useMemo(
    () => Array.from(new Set(batches.map((b) => b.category))).sort(),
    [batches],
  );
  const districts = useMemo(
    () => Array.from(new Set(batches.map((b) => b.district))).sort(),
    [batches],
  );

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    categoryFilter !== "all" ||
    districtFilter !== "all" ||
    sortBy !== "default";

  const resetFilters = () => {
    setSearchQuery("");
    setCategoryFilter("all");
    setDistrictFilter("all");
    setSortBy("default");
    setCurrentPage(1);
  };

  const filteredBatches = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = batches.filter(
      (b) =>
        (categoryFilter === "all" || b.category === categoryFilter) &&
        (districtFilter === "all" || b.district === districtFilter) &&
        (!query ||
          [b.cropName, b.title, b.district, b.category, b.farmName]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(query)),
    );

    if (sortBy === "price-asc") {
      filtered.sort((a, b) => a.pricePerKg - b.pricePerKg);
    } else if (sortBy === "price-desc") {
      filtered.sort((a, b) => b.pricePerKg - a.pricePerKg);
    }

    return typeof limit === "number" ? filtered.slice(0, limit) : filtered;
  }, [batches, searchQuery, categoryFilter, districtFilter, sortBy, limit]);

  const totalPages = Math.max(1, Math.ceil(filteredBatches.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedBatches = filteredBatches.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );
  const pageWindowStart = Math.max(
    1,
    Math.min(safePage - 2, totalPages - 4),
  );
  const pageNumbers = Array.from(
    { length: Math.min(totalPages, pageWindowStart + 4) - pageWindowStart + 1 },
    (_, i) => pageWindowStart + i,
  );

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs font-medium text-text-muted">
          Search harvests
          <span className="relative mt-1 block">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Crop, title, district..."
              className="w-full rounded-lg border border-border-subtle bg-background py-2 pl-9 pr-3 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
            />
          </span>
        </label>

        <label className="text-xs font-medium text-text-muted">
          Category
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setCurrentPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs font-medium text-text-muted">
          District
          <select
            value={districtFilter}
            onChange={(e) => {
              setDistrictFilter(e.target.value);
              setCurrentPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="all">All districts</option>
            {districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs font-medium text-text-muted">
          Sort by
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as SortOption);
              setCurrentPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="default">Default</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </label>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        {hasActiveFilters ? (
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            Clear filters
          </Button>
        ) : null}
        <Button
          variant="outline"
          size="sm"
          className="ml-auto"
          isLoading={loading}
          onClick={load}
          leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
        >
          Refresh
        </Button>
      </div>

      {loading && (
        <div
          className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          role="status"
          aria-label="Loading harvest batches"
        >
          {Array.from({ length: PAGE_SIZE }, (_, i) => (
            <HarvestCardSkeleton key={i} />
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="mt-8 flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center text-sm text-destructive">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
          <p>{error}</p>
          <Button variant="outline" size="sm" onClick={load}>
            Retry
          </Button>
        </div>
      )}

      {!loading && !error && (
        <p
          className="mt-6 text-right text-xs font-medium text-text-muted"
          aria-live="polite"
        >
          {filteredBatches.length}{" "}
          {filteredBatches.length === 1 ? "harvest" : "harvests"} found
        </p>
      )}

      {!loading && !error && filteredBatches.length === 0 && (
        <div className="mt-4 rounded-xl border border-border-subtle bg-background p-8 text-center text-sm text-text-muted">
          <p>
            {batches.length === 0
              ? "No open harvest batches are available right now."
              : "No harvests match your search or selected filters."}
          </p>
          {batches.length > 0 && hasActiveFilters ? (
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={resetFilters}
            >
              Clear filters
            </Button>
          ) : null}
        </div>
      )}

      {!loading && !error && paginatedBatches.length > 0 && (
        <>
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {paginatedBatches.map((batch) => (
              <HarvestCard key={batch._id} batch={batch} />
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Harvest listings pagination"
              className="mt-8 flex flex-wrap items-center justify-center gap-2"
            >
              <Button
                variant="outline"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage(safePage - 1)}
                leftIcon={
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                }
              >
                Previous
              </Button>

              {pageNumbers.map((page) => (
                <Button
                  key={page}
                  variant={page === safePage ? "primary" : "outline"}
                  size="sm"
                  aria-current={page === safePage ? "page" : undefined}
                  aria-label={`Page ${page}`}
                  onClick={() => setCurrentPage(page)}
                  className="min-w-9"
                >
                  {page}
                </Button>
              ))}

              <Button
                variant="outline"
                size="sm"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage(safePage + 1)}
                rightIcon={
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                }
              >
                Next
              </Button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
