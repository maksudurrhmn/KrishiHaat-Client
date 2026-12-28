"use client";

import {
  getErrorMessage,
  useBuyerOrders,
} from "@/components/features/dashboard/buyer-orders-query";
import { Button, ButtonLink } from "@/components/ui";
import { formatCurrency, formatWeight } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { AlertCircle, Sprout } from "lucide-react";

export default function UserOverviewPage() {
  const { user } = useAuth();
  const ordersQuery = useBuyerOrders();
  const orders = ordersQuery.data ?? [];

  // ponytail: only paid orders count as purchased/spent; unpaid or cancelled totals are excluded.
  const paidOrders = orders.filter((order) => order.paymentStatus === "paid");
  const activeOrders = orders.filter(
    (order) => order.status === "confirmed" || order.status === "dispatched",
  );
  const totalKg = paidOrders.reduce((sum, order) => sum + order.quantityKg, 0);
  const totalSpent = paidOrders.reduce(
    (sum, order) => sum + order.totalAmount,
    0,
  );

  const stats = [
    { label: "Total Orders", value: String(orders.length) },
    { label: "Active Orders", value: String(activeOrders.length) },
    { label: "Total Kg Purchased", value: formatWeight(totalKg) },
    { label: "Total Spent (BDT)", value: formatCurrency(totalSpent) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-main">
            Welcome back, {user?.name.split(" ")[0] ?? "there"}
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Track your pre-orders and payment status. To place a new order,
            browse the public harvest marketplace.
          </p>
        </div>
        <ButtonLink href="/harvests" variant="primary" size="md">
          <Sprout className="h-4 w-4" aria-hidden="true" />
          Browse Harvests
        </ButtonLink>
      </div>

      {ordersQuery.isLoading ? (
        <p className="rounded-2xl border border-border-subtle bg-surface py-12 text-center text-sm text-text-muted" role="status">
          Loading your overview...
        </p>
      ) : ordersQuery.error ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-6 text-center text-sm text-destructive">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
          <p>{getErrorMessage(ordersQuery.error)}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void ordersQuery.refetch()}
          >
            Retry
          </Button>
        </div>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-border-subtle bg-surface p-5"
              >
                <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
                  {stat.label}
                </p>
                <p className="mt-2 text-2xl font-semibold text-primary">
                  {stat.value}
                </p>
              </div>
            ))}
          </section>

          <section className="rounded-2xl border border-border-subtle bg-surface p-5 sm:p-6">
            <h2 className="text-base font-semibold text-text-main">
              Delivery contact
            </h2>
            <p className="mt-2 text-sm text-text-main">
              {user?.phone || "No phone saved"}
            </p>
            <p className="text-sm text-text-muted">
              {[user?.district, user?.address].filter(Boolean).join(", ") ||
                "No delivery address saved"}
            </p>
          </section>
        </>
      )}
    </div>
  );
}
