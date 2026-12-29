"use client";

import { useAdminOrderSummary, useAdminOrders } from "@/components/features/dashboard/admin-data";
import { StatusBadge } from "@/components/features/dashboard/dashboard-ui";
import { Button } from "@/components/ui";
import { formatCurrency, formatDate, formatWeight, getErrorMessage } from "@/lib/utils";
import { AlertCircle, ArrowUpDown, RefreshCw, Search } from "lucide-react";
import { useMemo, useState } from "react";

type SortKey = "date" | "amount";

export default function AdminTransactionsPage() {
  const ordersQuery = useAdminOrders();
  const summaryQuery = useAdminOrderSummary();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [payment, setPayment] = useState("all");
  const [sort, setSort] = useState<SortKey>("date");
  const [dir, setDir] = useState<"desc" | "asc">("desc");

  const orders = useMemo(() => ordersQuery.data ?? [], [ordersQuery.data]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = orders.filter((o) => {
      if (status !== "all" && o.status !== status) return false;
      if (payment !== "all" && o.paymentStatus !== payment) return false;
      if (!q) return true;
      return [o.tranId, o.cropName, o.batchTitle, o.buyerName, o.buyerEmail, o.operatorName, o.operatorEmail]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
    rows.sort((a, b) => {
      const av = sort === "amount" ? a.totalAmount : new Date(a.createdAt ?? 0).getTime();
      const bv = sort === "amount" ? b.totalAmount : new Date(b.createdAt ?? 0).getTime();
      return dir === "asc" ? av - bv : bv - av;
    });
    return rows;
  }, [orders, query, status, payment, sort, dir]);

  const loading = ordersQuery.isLoading || summaryQuery.isLoading;
  const error = ordersQuery.error ?? summaryQuery.error;

  const toggleSort = (key: SortKey) => {
    if (sort === key) setDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSort(key); setDir("desc"); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Admin</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-text-main">Transactions</h1>
          <p className="mt-1 text-sm text-text-muted">All platform orders with amount and payment status.</p>
        </div>
        <Button variant="outline" size="sm" isLoading={ordersQuery.isFetching || summaryQuery.isFetching} onClick={() => { void ordersQuery.refetch(); void summaryQuery.refetch(); }} leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}>
          Refresh
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border-subtle bg-surface p-5 shadow-2xs">
          <p className="text-xs font-medium uppercase tracking-wider text-text-muted">Total platform revenue</p>
          <p className="mt-2 text-2xl font-bold text-primary">{formatCurrency(summaryQuery.data?.totalRevenue ?? 0)}</p>
          <p className="mt-1 text-xs text-text-muted">Paid orders only. Refund-pending orders excluded.</p>
        </div>
        <div className="rounded-xl border border-border-subtle bg-surface p-5 shadow-2xs">
          <p className="text-xs font-medium uppercase tracking-wider text-text-muted">Paid orders</p>
          <p className="mt-2 text-2xl font-bold text-primary">{summaryQuery.data?.paidOrders ?? 0}</p>
          <p className="mt-1 text-xs text-text-muted">Orders with successful payment.</p>
        </div>
      </div>

      <div className="rounded-xl border border-border-subtle bg-surface p-5 shadow-2xs sm:p-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <label className="block flex-1 text-sm font-medium text-text-main">
            Search
            <div className="relative mt-1.5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" aria-hidden="true" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Order ref, buyer, operator, crop..." className="w-full rounded-lg border border-border-subtle bg-background py-2.5 pl-9 pr-3.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary" />
            </div>
          </label>
          <label className="block text-sm font-medium text-text-main sm:min-w-44">
            Order status
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="mt-1.5 w-full rounded-lg border border-border-subtle bg-background px-3.5 py-2.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary">
              <option value="all">All statuses</option>
              {["pending","confirmed","dispatched","delivered","cancelled","failed"].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium text-text-main sm:min-w-44">
            Payment status
            <select value={payment} onChange={(e) => setPayment(e.target.value)} className="mt-1.5 w-full rounded-lg border border-border-subtle bg-background px-3.5 py-2.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary">
              <option value="all">All payments</option>
              {["unpaid","paid","refund_pending"].map((s) => <option key={s} value={s}>{s.replace("_"," ")}</option>)}
            </select>
          </label>
        </div>

        <div className="mt-6">
          {loading ? (
            <p className="py-10 text-center text-sm text-text-muted" role="status">Loading orders...</p>
          ) : error ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center text-sm text-destructive">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
              <p>{getErrorMessage(error)}</p>
              <Button variant="outline" size="sm" onClick={() => { void ordersQuery.refetch(); void summaryQuery.refetch(); }}>Retry</Button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-border-subtle bg-background px-6 py-12 text-center">
              <p className="text-sm font-medium text-text-main">{orders.length === 0 ? "No orders yet" : "No matching orders"}</p>
              <p className="mt-1 text-sm text-text-muted">{orders.length === 0 ? "Platform orders will appear here." : "Try clearing search or filters."}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border-subtle text-xs uppercase tracking-wider text-text-muted">
                    <th className="pb-3 pr-4 font-medium">Order</th>
                    <th className="pb-3 pr-4 font-medium">Buyer</th>
                    <th className="pb-3 pr-4 font-medium">Operator</th>
                    <th className="pb-3 pr-4 font-medium">
                      <button type="button" onClick={() => toggleSort("amount")} className="inline-flex items-center gap-1 hover:text-text-main">
                        Amount <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="pb-3 pr-4 font-medium">Order status</th>
                    <th className="pb-3 pr-4 font-medium">Payment status</th>
                    <th className="pb-3 font-medium">
                      <button type="button" onClick={() => toggleSort("date")} className="inline-flex items-center gap-1 hover:text-text-main">
                        Date <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {filtered.map((order) => (
                    <tr key={order._id} className="hover:bg-background/60">
                      <td className="py-3 pr-4">
                        <p className="font-medium text-text-main">{order.cropName}</p>
                        <p className="text-xs text-text-muted">{order.batchTitle}</p>
                        <p className="mt-0.5 text-xs text-text-muted">{order.tranId}</p>
                      </td>
                      <td className="py-3 pr-4"><p className="text-text-main">{order.buyerName}</p><p className="text-xs text-text-muted">{order.buyerEmail}</p></td>
                      <td className="py-3 pr-4"><p className="text-text-main">{order.operatorName}</p><p className="text-xs text-text-muted">{order.operatorEmail}</p></td>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-text-main">{formatCurrency(order.totalAmount)}</p>
                        <p className="text-xs text-text-muted">{formatWeight(order.quantityKg)} · delivery {formatCurrency(order.deliveryCharge)}</p>
                      </td>
                      <td className="py-3 pr-4"><StatusBadge kind="order" value={order.status} /></td>
                      <td className="py-3 pr-4"><StatusBadge kind="payment" value={order.paymentStatus} /></td>
                      <td className="py-3 text-xs text-text-muted">{order.createdAt ? formatDate(order.createdAt) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-4 text-xs text-text-muted">Showing {filtered.length} of {orders.length} orders.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
