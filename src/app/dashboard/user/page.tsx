"use client";

import { useBuyerOrders, useBuyerSummary } from "@/components/features/dashboard/buyer-orders-query";
import { StatusBadge } from "@/components/features/dashboard/dashboard-ui";
import { Button, ButtonLink } from "@/components/ui";
import { formatCurrency, formatDate, formatWeight, getErrorMessage } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { AlertCircle, ArrowRight, ShoppingBag, Wallet } from "lucide-react";

export default function UserOverviewPage() {
  const { user } = useAuth();
  const ordersQuery = useBuyerOrders();
  const summaryQuery = useBuyerSummary();
  const orders = ordersQuery.data ?? [];
  const recent = orders.slice(0, 5);
  const activeOrders = orders.filter((o) => o.status === "pending" || o.status === "confirmed" || o.status === "dispatched").length;

  const stats = [
    { label: "Total Spent", value: formatCurrency(summaryQuery.data?.totalSpent ?? 0), hint: "Paid orders only" },
    { label: "Paid Orders", value: String(summaryQuery.data?.paidOrders ?? 0), hint: "Successfully paid" },
    { label: "Active Orders", value: String(activeOrders), hint: "Pending to dispatched" },
    { label: "Total Orders", value: String(orders.length), hint: "All time" },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-2xs sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Buyer overview</p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-text-main">
              Welcome back{user?.name ? `, ${user.name.split(/\s+/)[0]}` : ""}
            </h1>
            <p className="mt-1 text-sm text-text-muted">
              Track your pre-orders, payments, and delivery progress.
            </p>
          </div>
          <ButtonLink href="/harvests" variant="primary" size="md" leftIcon={<ShoppingBag className="h-4 w-4" aria-hidden="true" />}>
            Browse Harvests
          </ButtonLink>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl border border-border-subtle bg-surface p-5 shadow-2xs">
            <p className="text-xs font-medium uppercase tracking-wider text-text-muted">{stat.label}</p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-primary">{stat.value}</p>
            <p className="mt-1 text-xs text-text-muted">{stat.hint}</p>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-border-subtle bg-surface shadow-2xs">
        <div className="flex items-center justify-between gap-3 border-b border-border-subtle px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-text-main">Recent orders</h2>
            <p className="mt-0.5 text-sm text-text-muted">Your latest harvest pre-orders.</p>
          </div>
          <ButtonLink href="/dashboard/user/orders" variant="ghost" size="sm" rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
            View all
          </ButtonLink>
        </div>

        {ordersQuery.isLoading ? (
          <p className="py-10 text-center text-sm text-text-muted" role="status">Loading orders...</p>
        ) : ordersQuery.error ? (
          <div className="m-5 flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center text-sm text-destructive">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
            <p>{getErrorMessage(ordersQuery.error)}</p>
            <Button variant="outline" size="sm" onClick={() => void ordersQuery.refetch()}>Retry</Button>
          </div>
        ) : recent.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-accent-light text-accent">
              <Wallet className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mt-4 text-sm font-medium text-text-main">No orders yet</p>
            <p className="mt-1 text-sm text-text-muted">Browse harvest batches and place your first pre-order.</p>
            <ButtonLink href="/harvests" variant="primary" size="sm" className="mt-5">Explore harvests</ButtonLink>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle text-xs uppercase tracking-wider text-text-muted">
                  <th className="px-5 py-3 font-medium sm:px-6">Order</th>
                  <th className="px-4 py-3 font-medium">Quantity</th>
                  <th className="px-4 py-3 font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {recent.map((order) => (
                  <tr key={order._id} className="hover:bg-background/60">
                    <td className="px-5 py-3 sm:px-6">
                      <p className="font-medium text-text-main">{order.batchTitle}</p>
                      <p className="text-xs text-text-muted">{order.cropName} · {order.tranId}</p>
                    </td>
                    <td className="px-4 py-3 text-text-muted">{formatWeight(order.quantityKg)}</td>
                    <td className="px-4 py-3 font-medium text-text-main">{formatCurrency(order.totalAmount)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <StatusBadge kind="order" value={order.status} />
                        <StatusBadge kind="payment" value={order.paymentStatus} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-text-muted">{order.createdAt ? formatDate(order.createdAt) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
