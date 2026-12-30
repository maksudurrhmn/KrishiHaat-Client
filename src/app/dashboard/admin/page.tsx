"use client";

import {
  useAdminAnalytics,
  useAdminOrderSummary,
} from "@/components/features/dashboard/admin-data";
import { StatusBadge } from "@/components/features/dashboard/dashboard-ui";
import { Button, ButtonLink } from "@/components/ui";
import {
  formatCurrency,
  formatDate,
  formatWeight,
  getErrorMessage,
} from "@/lib/utils";
import {
  AlertCircle,
  ArrowRight,
  BadgeDollarSign,
  CircleDollarSign,
  Package,
  ShoppingBag,
  Users,
} from "lucide-react";

export default function AdminOverviewPage() {
  const analyticsQuery = useAdminAnalytics();
  const summaryQuery = useAdminOrderSummary();
  const analytics = analyticsQuery.data;
  const overview = analytics?.overview;
  const loading = analyticsQuery.isLoading || summaryQuery.isLoading;
  const error = analyticsQuery.error ?? summaryQuery.error;

  const topFarmerGroups = [...(analytics?.topFarmerGroups ?? [])]
    .sort((a, b) => b.totalRevenue - a.totalRevenue)
    .slice(0, 3);

  const stats = overview
    ? [
        {
          label: "Total Revenue",
          value: formatCurrency(
            summaryQuery.data?.totalRevenue ?? overview.totalRevenue,
          ),
          hint: "Paid orders only",
          icon: BadgeDollarSign,
        },
        {
          label: "Paid Orders",
          value: String(summaryQuery.data?.paidOrders ?? 0),
          hint: "Successful payments",
          icon: CircleDollarSign,
        },
        {
          label: "Total Orders",
          value: String(overview.totalOrders),
          hint: "All platform orders",
          icon: ShoppingBag,
        },
        {
          label: "Total Users",
          value: String(overview.totalUsers),
          hint: `${overview.totalBuyers} buyers · ${overview.totalOperators} operators`,
          icon: Users,
        },
        {
          label: "Open Batches",
          value: String(overview.openBatches),
          hint: `${overview.totalBatches} total batches`,
          icon: Package,
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-2xs sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              Admin overview
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-text-main">
              Platform dashboard
            </h1>
            <p className="mt-1 text-sm text-text-muted">
              Monitor orders, revenue, users, and platform activity.
            </p>
          </div>
          <ButtonLink
            href="/dashboard/admin/transactions"
            variant="outline"
            size="md"
            rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
          >
            View transactions
          </ButtonLink>
        </div>
      </div>

      {loading ? (
        <p
          className="rounded-xl border border-border-subtle bg-surface py-12 text-center text-sm text-text-muted"
          role="status"
        >
          Loading analytics...
        </p>
      ) : error || !analytics || !overview ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center text-sm text-destructive">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
          <p>{getErrorMessage(error)}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void analyticsQuery.refetch();
              void summaryQuery.refetch();
            }}
          >
            Retry
          </Button>
        </div>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-border-subtle bg-surface p-5 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
                    {stat.label}
                  </p>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-light text-accent">
                    <stat.icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-2 text-2xl font-bold tracking-tight text-primary">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs text-text-muted">{stat.hint}</p>
              </div>
            ))}
          </section>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-xl border border-border-subtle bg-surface p-6 shadow-2xs">
              <h2 className="text-base font-semibold text-text-main">
                Top Farmer Groups
              </h2>
              <p className="mt-0.5 text-sm text-text-muted">By revenue</p>
              {topFarmerGroups.length === 0 ? (
                <p className="mt-4 text-sm text-text-muted">
                  No paid farmer group revenue yet.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-border-subtle">
                  {topFarmerGroups.map((group, index) => (
                    <li
                      key={group.operatorId}
                      className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-light text-xs font-semibold text-accent">
                          {index + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-text-main">
                            {group.groupName}
                          </p>
                          <p className="truncate text-xs text-text-muted">
                            {group.operatorName}
                          </p>
                        </div>
                      </div>
                      <p className="shrink-0 text-sm font-semibold text-primary">
                        {formatCurrency(group.totalRevenue)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {(
              [
                [
                  "Order status",
                  Object.entries(analytics.orderStatusBreakdown).sort(
                    (a, b) => b[1] - a[1],
                  ),
                ],
                [
                  "Payment status",
                  (["paid", "unpaid", "refund_pending"] as const).map(
                    (status) => [
                      status,
                      analytics.paymentStatusBreakdown[status] ?? 0,
                    ],
                  ) as [string, number][],
                ],
              ] as [string, [string, number][]][]
            ).map(([title, entries]) => {
              const max = Math.max(1, ...entries.map(([, count]) => count));
              return (
                <div
                  key={title}
                  className="rounded-xl border border-border-subtle bg-surface p-6 shadow-2xs"
                >
                  <h2 className="text-base font-semibold text-text-main">
                    {title}
                  </h2>
                  {entries.length === 0 ? (
                    <p className="mt-4 text-sm text-text-muted">No data yet.</p>
                  ) : (
                    <ul className="mt-4 space-y-3">
                      {entries.map(([status, count]) => (
                        <li key={status}>
                          <div className="flex justify-between text-xs">
                            <span className="font-medium capitalize text-text-main">
                              {status.replace(/_/g, " ")}
                            </span>
                            <span className="text-text-muted">{count}</span>
                          </div>
                          <div className="mt-1.5 h-2 rounded-full bg-surface-hover">
                            <div
                              className="h-2 rounded-full bg-primary"
                              style={{ width: `${(count / max) * 100}%` }}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>

          <section className="rounded-xl border border-border-subtle bg-surface shadow-2xs">
            <div className="flex items-center justify-between gap-3 border-b border-border-subtle px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-base font-semibold text-text-main">
                  Recent orders
                </h2>
                <p className="mt-0.5 text-sm text-text-muted">
                  Latest platform orders.
                </p>
              </div>
              <ButtonLink
                href="/dashboard/admin/transactions"
                variant="ghost"
                size="sm"
                rightIcon={
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                }
              >
                All orders
              </ButtonLink>
            </div>
            {analytics.recentOrders.length === 0 ? (
              <p className="px-6 py-10 text-center text-sm text-text-muted">
                No orders yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-border-subtle text-xs uppercase tracking-wider text-text-muted">
                      <th className="px-5 py-3 font-medium sm:px-6">Order</th>
                      <th className="px-4 py-3 font-medium">Buyer</th>
                      <th className="px-4 py-3 font-medium">Operator</th>
                      <th className="px-4 py-3 font-medium">Qty</th>
                      <th className="px-4 py-3 font-medium">Total</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {analytics.recentOrders.map((order) => (
                      <tr key={order._id} className="hover:bg-background/60">
                        <td className="px-5 py-3 sm:px-6">
                          <p className="font-medium text-text-main">
                            {order.cropName}
                          </p>
                          <p className="text-xs text-text-muted">
                            {order.tranId}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-text-main">{order.buyerName}</p>
                          <p className="text-xs text-text-muted">
                            {order.buyerEmail}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-text-muted">
                          {order.operatorName}
                        </td>
                        <td className="px-4 py-3 text-text-muted">
                          {formatWeight(order.quantityKg)}
                        </td>
                        <td className="px-4 py-3 font-medium text-text-main">
                          {formatCurrency(order.totalAmount)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            <StatusBadge kind="order" value={order.status} />
                            <StatusBadge
                              kind="payment"
                              value={order.paymentStatus}
                            />
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-text-muted">
                          {order.createdAt ? formatDate(order.createdAt) : "—"}
                        </td>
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
