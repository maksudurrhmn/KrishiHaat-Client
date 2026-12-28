"use client";

import { useAdminAnalytics } from "@/components/features/dashboard/admin-data";
import {
  formatLabel,
  ORDER_STATUS_STYLES,
  PAYMENT_STATUS_STYLES,
} from "@/components/features/dashboard/dashboard-shared";
import { Badge, Button, ButtonLink } from "@/components/ui";
import {
  formatCurrency,
  formatDate,
  formatWeight,
  getErrorMessage,
} from "@/lib/utils";
import { AlertCircle, RefreshCw, Sprout } from "lucide-react";

export default function AdminOverviewPage() {
  const analyticsQuery = useAdminAnalytics();
  const analytics = analyticsQuery.data;
  const overview = analytics?.overview;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border-subtle bg-surface p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <Badge variant="primary">Administrator</Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-text-main">
              Platform Overview
            </h1>
            <p className="mt-1 text-sm text-text-muted">
              Monitor platform activity, review operator applications, and
              manage crops.
            </p>
          </div>
          <ButtonLink
            href="/harvests"
            variant="outline"
            size="md"
            className="self-start"
            leftIcon={<Sprout className="h-4 w-4" aria-hidden="true" />}
          >
            View Marketplace
          </ButtonLink>
        </div>
      </div>

      {analyticsQuery.isLoading ? (
        <p className="py-10 text-center text-sm text-text-muted" role="status">
          Loading analytics...
        </p>
      ) : analyticsQuery.error || !analytics || !overview ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center text-sm text-destructive">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
          <p>{getErrorMessage(analyticsQuery.error)}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void analyticsQuery.refetch()}
          >
            Retry
          </Button>
        </div>
      ) : (
        <>
          <div className="flex justify-end">
            <Button
              variant="outline"
              size="sm"
              isLoading={analyticsQuery.isFetching}
              onClick={() => void analyticsQuery.refetch()}
              leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
            >
              Refresh
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              ["Total Users", overview.totalUsers],
              ["Total Buyers", overview.totalBuyers],
              ["Total Operators", overview.totalOperators],
              ["Verified Operators", overview.verifiedOperators],
              ["Pending Operators", overview.pendingOperators],
              ["Total Crops", overview.totalCrops],
              ["Active Crops", overview.activeCrops],
              ["Total Batches", overview.totalBatches],
              ["Total Orders", overview.totalOrders],
              ["Total Payments", overview.totalPayments],
              ["Total Revenue", formatCurrency(overview.totalRevenue)],
            ].map(([label, value]) => (
              <div
                key={String(label)}
                className="rounded-xl border border-border-subtle bg-surface p-5"
              >
                <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
                  {label}
                </p>
                <p className="mt-2 text-2xl font-bold text-primary">{value}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {[
              ["Order Status Breakdown", analytics.orderStatusBreakdown],
              ["Payment Status Breakdown", analytics.paymentStatusBreakdown],
            ].map(([title, breakdown]) => {
              const entries = Object.entries(
                breakdown as Record<string, number>,
              ).sort((a, b) => b[1] - a[1]);
              const max = Math.max(1, ...entries.map(([, count]) => count));

              return (
                <div
                  key={String(title)}
                  className="rounded-xl border border-border-subtle bg-surface p-6"
                >
                  <h2 className="text-base font-semibold">{String(title)}</h2>
                  {entries.length === 0 ? (
                    <p className="mt-4 text-sm text-text-muted">No data yet.</p>
                  ) : (
                    <ul className="mt-4 space-y-3">
                      {entries.map(([status, count]) => (
                        <li key={status}>
                          <div className="flex justify-between text-xs">
                            <span className="font-medium text-text-main">
                              {formatLabel(status)}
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

          <div className="rounded-xl border border-border-subtle bg-surface p-6">
            <h2 className="text-base font-semibold">Monthly Revenue</h2>
            {analytics.monthlyRevenue.length === 0 ? (
              <p className="mt-4 text-sm text-text-muted">
                No paid payments recorded yet.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {analytics.monthlyRevenue.map((month) => (
                  <li key={month._id}>
                    <div className="flex justify-between text-xs">
                      <span className="font-medium">{month._id}</span>
                      <span className="text-text-muted">
                        {formatCurrency(month.revenue)} · {month.payments}{" "}
                        payments
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 rounded-full bg-surface-hover">
                      <div
                        className="h-2 rounded-full bg-accent"
                        style={{
                          width: `${
                            (month.revenue /
                              Math.max(
                                1,
                                ...analytics.monthlyRevenue.map(
                                  (item) => item.revenue,
                                ),
                              )) *
                            100
                          }%`,
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-border-subtle bg-surface p-6">
            <h2 className="text-base font-semibold">Recent Orders</h2>
            {analytics.recentOrders.length === 0 ? (
              <p className="mt-4 text-sm text-text-muted">No orders yet.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-border-subtle text-xs uppercase tracking-wider text-text-muted">
                      <th className="pb-3 pr-4 font-medium">Reference</th>
                      <th className="pb-3 pr-4 font-medium">Crop</th>
                      <th className="pb-3 pr-4 font-medium">Buyer</th>
                      <th className="pb-3 pr-4 font-medium">Operator</th>
                      <th className="pb-3 pr-4 font-medium">Quantity</th>
                      <th className="pb-3 pr-4 font-medium">Total</th>
                      <th className="pb-3 pr-4 font-medium">Status</th>
                      <th className="pb-3 pr-4 font-medium">Payment</th>
                      <th className="pb-3 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {analytics.recentOrders.map((order) => (
                      <tr key={order._id}>
                        <td className="py-3 pr-4 text-xs font-medium">
                          {order.tranId}
                        </td>
                        <td className="py-3 pr-4">{order.cropName}</td>
                        <td className="py-3 pr-4">
                          <span className="block">{order.buyerName}</span>
                          <span className="text-xs text-text-muted">
                            {order.buyerEmail}
                          </span>
                        </td>
                        <td className="py-3 pr-4">{order.operatorName}</td>
                        <td className="py-3 pr-4">
                          {formatWeight(order.quantityKg)}
                        </td>
                        <td className="py-3 pr-4 font-medium">
                          {formatCurrency(order.totalAmount)}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge
                            variant={
                              ORDER_STATUS_STYLES[order.status] ?? "neutral"
                            }
                          >
                            {order.status}
                          </Badge>
                        </td>
                        <td className="py-3 pr-4">
                          <Badge
                            variant={
                              PAYMENT_STATUS_STYLES[order.paymentStatus] ??
                              "neutral"
                            }
                          >
                            {order.paymentStatus.replace("_", " ")}
                          </Badge>
                        </td>
                        <td className="py-3 text-xs text-text-muted">
                          {order.createdAt ? formatDate(order.createdAt) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
