"use client";

import { useOperatorAccess, useOperatorBatches, useOperatorOrders, useOperatorSummary } from "@/components/features/dashboard/operator-data";
import { OperatorVerificationBanner } from "@/components/features/dashboard/operator-verification-banner";
import { StatusBadge } from "@/components/features/dashboard/dashboard-ui";
import { Badge, Button, ButtonLink } from "@/components/ui";
import { formatCurrency, formatDate, formatWeight, getErrorMessage } from "@/lib/utils";
import { AlertCircle, ArrowRight, Package, Plus, Sprout, Truck, Wallet } from "lucide-react";

export default function OperatorOverviewPage() {
  const { user, isOperator, isVerifiedOperator, isRejectedOperator } = useOperatorAccess();
  const batchesQuery = useOperatorBatches(isOperator);
  const ordersQuery = useOperatorOrders(isOperator);
  const summaryQuery = useOperatorSummary(isOperator);

  const batches = batchesQuery.data ?? [];
  const orders = ordersQuery.data ?? [];
  const openBatches = batches.filter((b) => b.status === "open").length;
  const pendingFulfillment = orders.filter((o) => o.paymentStatus === "paid" && (o.status === "confirmed" || o.status === "dispatched")).length;
  const recentOrders = orders.slice(0, 5);
  const queryError = batchesQuery.error ?? ordersQuery.error ?? summaryQuery.error;
  const loading = batchesQuery.isLoading || ordersQuery.isLoading || summaryQuery.isLoading;

  const stats = [
    { label: "Total Revenue", value: formatCurrency(summaryQuery.data?.totalRevenue ?? 0), hint: "Paid orders only", icon: Wallet },
    { label: "Paid Orders", value: String(summaryQuery.data?.paidOrders ?? 0), hint: "Successful payments", icon: Package },
    { label: "Open Batches", value: String(openBatches), hint: `${batches.length} total batches`, icon: Sprout },
    { label: "To Fulfill", value: String(pendingFulfillment), hint: "Confirmed or dispatched", icon: Truck },
  ];

  return (
    <div className="space-y-6">
      <OperatorVerificationBanner />

      <div className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-2xs sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge variant="outline">Farm Operator</Badge>
              <Badge variant={isVerifiedOperator ? "accent" : "destructive"}>
                {isVerifiedOperator ? "Verified" : isRejectedOperator ? "Application Rejected" : "Pending Verification"}
              </Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-text-main">{user?.farmName || "Farm Dashboard"}</h1>
            <p className="mt-1 text-sm text-text-muted">Manage harvest batches, fulfill orders, and track paid revenue.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start">
            {isVerifiedOperator ? (
              <ButtonLink href="/dashboard/operator/add-batch" variant="primary" size="md" leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>Add Batch</ButtonLink>
            ) : null}
            <ButtonLink href="/dashboard/operator/orders" variant="outline" size="md">View Orders</ButtonLink>
          </div>
        </div>
      </div>

      {loading ? (
        <p className="rounded-xl border border-border-subtle bg-surface py-12 text-center text-sm text-text-muted" role="status">Loading overview...</p>
      ) : queryError ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center text-sm text-destructive">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
          <p>{getErrorMessage(queryError)}</p>
          <Button variant="outline" size="sm" onClick={() => { void batchesQuery.refetch(); void ordersQuery.refetch(); void summaryQuery.refetch(); }}>Retry</Button>
        </div>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="rounded-xl border border-border-subtle bg-surface p-5 shadow-2xs">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-medium uppercase tracking-wider text-text-muted">{stat.label}</p>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-light text-accent"><stat.icon className="h-4 w-4" aria-hidden="true" /></span>
                </div>
                <p className="mt-2 text-2xl font-bold tracking-tight text-primary">{stat.value}</p>
                <p className="mt-1 text-xs text-text-muted">{stat.hint}</p>
              </div>
            ))}
          </section>

          <section className="rounded-xl border border-border-subtle bg-surface shadow-2xs">
            <div className="flex items-center justify-between gap-3 border-b border-border-subtle px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-base font-semibold text-text-main">Recent orders</h2>
                <p className="mt-0.5 text-sm text-text-muted">Latest pre-orders for your batches.</p>
              </div>
              <ButtonLink href="/dashboard/operator/orders" variant="ghost" size="sm" rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>View all</ButtonLink>
            </div>
            {recentOrders.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm font-medium text-text-main">No orders yet</p>
                <p className="mt-1 text-sm text-text-muted">Orders for your harvest batches will appear here.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-border-subtle text-xs uppercase tracking-wider text-text-muted">
                      <th className="px-5 py-3 font-medium sm:px-6">Order</th>
                      <th className="px-4 py-3 font-medium">Buyer</th>
                      <th className="px-4 py-3 font-medium">Qty</th>
                      <th className="px-4 py-3 font-medium">Total</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {recentOrders.map((order) => (
                      <tr key={order._id} className="hover:bg-background/60">
                        <td className="px-5 py-3 sm:px-6">
                          <p className="font-medium text-text-main">{order.batchTitle}</p>
                          <p className="text-xs text-text-muted">{order.cropName} · {order.tranId}</p>
                        </td>
                        <td className="px-4 py-3 text-text-muted">{order.buyerName}</td>
                        <td className="px-4 py-3 text-text-muted">{formatWeight(order.quantityKg)}</td>
                        <td className="px-4 py-3 font-medium text-text-main">{formatCurrency(order.totalAmount)}</td>
                        <td className="px-4 py-3"><div className="flex flex-wrap gap-1.5"><StatusBadge kind="order" value={order.status} /><StatusBadge kind="payment" value={order.paymentStatus} /></div></td>
                        <td className="px-4 py-3 text-xs text-text-muted">{order.createdAt ? formatDate(order.createdAt) : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
