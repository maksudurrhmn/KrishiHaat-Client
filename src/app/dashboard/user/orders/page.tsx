"use client";

import {
  getErrorMessage,
  useBuyerOrderPayment,
  useBuyerOrders,
} from "@/components/features/dashboard/buyer-orders-query";
import { Badge, Button, ButtonLink } from "@/components/ui";
import { apiClient } from "@/lib/api/client";
import { formatCurrency, formatDate, formatWeight } from "@/lib/utils";
import type { Batch, Order, OrderPaymentStatus, OrderStatus } from "@/types";
import { useQueries } from "@tanstack/react-query";
import {
  AlertCircle,
  MapPin,
  RefreshCw,
  Sprout,
} from "lucide-react";
import Image from "next/image";
import { useMemo, useState } from "react";

const ORDER_STATUS_STYLES: Record<
  OrderStatus,
  "primary" | "accent" | "neutral" | "destructive"
> = {
  pending: "neutral",
  confirmed: "accent",
  dispatched: "primary",
  delivered: "primary",
  failed: "destructive",
  cancelled: "destructive",
};

const PAYMENT_STATUS_STYLES: Record<
  OrderPaymentStatus,
  "primary" | "accent" | "neutral" | "destructive"
> = {
  unpaid: "neutral",
  paid: "accent",
  refund_pending: "destructive",
};

const FILTERS = [
  "all",
  "confirmed",
  "dispatched",
  "delivered",
  "cancelled",
  "failed",
] as const;
type StatusFilter = (typeof FILTERS)[number];

function batchIdOf(order: Order): string | null {
  return typeof order.batchId === "string" ? order.batchId : (order.batchId?._id ?? null);
}

function BatchThumb({ imageUrl, title }: { imageUrl?: string; title: string }) {
  return (
    <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-surface-hover">
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt={title}
          fill
          unoptimized
          sizes="64px"
          className="object-cover"
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center text-text-muted">
          <Sprout className="h-4 w-4" aria-hidden="true" />
        </span>
      )}
    </div>
  );
}

export default function UserOrdersPage() {
  const ordersQuery = useBuyerOrders();
  const { payingOrderId, payError, handlePayOrder } = useBuyerOrderPayment();
  const [filter, setFilter] = useState<StatusFilter>("all");
  const orders = useMemo(() => ordersQuery.data ?? [], [ordersQuery.data]);

  // ponytail: order API returns batchId only; fetch batch details individually
  // for image/farm/harvest date until the backend populates these on orders.
  const batchIds = useMemo(
    () =>
      Array.from(
        new Set(
          orders
            .map(batchIdOf)
            .filter((id): id is string => Boolean(id)),
        ),
      ),
    [orders],
  );

  const batchQueries = useQueries({
    queries: batchIds.map((id) => ({
      queryKey: ["batch", id],
      queryFn: async () => {
        const response = await apiClient.get<Batch>(`/api/batches/${id}`);
        return response.data;
      },
    })),
  });

  const batchById = useMemo(
    () =>
      new Map<string, Batch>(
        batchQueries.flatMap((query, index) =>
          query.data ? [[batchIds[index], query.data] as const] : [],
        ),
      ),
    [batchIds, batchQueries],
  );

  const visibleOrders =
    filter === "all"
      ? orders
      : orders.filter((order) => order.status === filter);

  const orderBadge = (order: Order) => (
    <Badge variant={ORDER_STATUS_STYLES[order.status] ?? "neutral"}>
      Order: {order.status}
    </Badge>
  );
  const paymentBadge = (order: Order) => (
    <Badge variant={PAYMENT_STATUS_STYLES[order.paymentStatus] ?? "neutral"}>
      Payment: {order.paymentStatus}
    </Badge>
  );
  const payButton = (order: Order) =>
    order.status === "pending" && order.paymentStatus === "unpaid" ? (
      <Button
        variant="primary"
        size="sm"
        isLoading={payingOrderId === order._id}
        onClick={() => void handlePayOrder(order._id)}
      >
        Pay Now
      </Button>
    ) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-main">
            My Orders
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Order and payment status shown here is confirmed by the server,
            including Stripe webhook updates.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          isLoading={ordersQuery.isFetching}
          onClick={() => void ordersQuery.refetch()}
          leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
        >
          Refresh
        </Button>
      </div>

      {payError && (
        <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{payError}</span>
        </div>
      )}

      <section className="rounded-2xl border border-border-subtle bg-surface p-5 sm:p-6">
        <div
          role="group"
          aria-label="Filter orders by status"
          className="flex flex-wrap gap-2"
        >
          {FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              aria-pressed={filter === status}
              onClick={() => setFilter(status)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                filter === status
                  ? "bg-primary text-primary-foreground"
                  : "bg-background text-text-muted hover:bg-surface-hover hover:text-text-main"
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {ordersQuery.isLoading ? (
            <p className="py-10 text-center text-sm text-text-muted" role="status">
              Loading orders...
            </p>
          ) : ordersQuery.error ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center text-sm text-destructive">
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
          ) : orders.length === 0 ? (
            <div className="rounded-xl border border-border-subtle bg-background p-8 text-center">
              <p className="text-sm text-text-muted">No orders yet.</p>
              <ButtonLink
                href="/harvests"
                variant="primary"
                size="sm"
                className="mt-4"
              >
                Explore Harvests
              </ButtonLink>
            </div>
          ) : visibleOrders.length === 0 ? (
            <div className="rounded-xl border border-border-subtle bg-background p-8 text-center">
              <p className="text-sm text-text-muted">
                No {filter} orders found.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => setFilter("all")}
              >
                Show All Orders
              </Button>
            </div>
          ) : (
            <>
              <div className="space-y-4 md:hidden">
                {visibleOrders.map((order) => {
                  const batch = batchById.get(batchIdOf(order) ?? "");
                  return (
                    <article
                      key={order._id}
                      className="rounded-xl border border-border-subtle bg-background p-4"
                    >
                      <div className="flex items-start gap-3">
                        <BatchThumb
                          imageUrl={batch?.imageUrl}
                          title={order.batchTitle}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                            {order.cropName}
                          </p>
                          <h2 className="mt-0.5 text-base font-semibold text-text-main">
                            {order.batchTitle}
                          </h2>
                          <p className="text-xs text-text-muted">
                            {batch?.farmName || order.operatorName}
                          </p>
                        </div>
                      </div>
                      <dl className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-surface p-3 text-xs">
                        <div>
                          <dt className="text-text-muted">Quantity</dt>
                          <dd className="font-semibold">
                            {formatWeight(order.quantityKg)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-text-muted">Total</dt>
                          <dd className="font-semibold">
                            {formatCurrency(order.totalAmount)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-text-muted">Harvest date</dt>
                          <dd className="font-semibold">
                            {batch?.harvestDate
                              ? formatDate(batch.harvestDate)
                              : "—"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-text-muted">Ordered on</dt>
                          <dd className="font-semibold">
                            {order.createdAt ? formatDate(order.createdAt) : "—"}
                          </dd>
                        </div>
                      </dl>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {orderBadge(order)}
                        {paymentBadge(order)}
                      </div>
                      <div className="mt-4 flex flex-col gap-3 border-t border-border-subtle pt-4 text-sm sm:flex-row sm:items-end sm:justify-between">
                        <p className="flex items-center gap-2 text-text-muted">
                          <MapPin
                            className="h-4 w-4 text-accent"
                            aria-hidden="true"
                          />
                          {order.deliveryDistrict}
                          {order.deliveryAddress
                            ? ` · ${order.deliveryAddress}`
                            : ""}
                        </p>
                        {payButton(order)}
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[940px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-border-subtle text-xs uppercase tracking-wider text-text-muted">
                      <th className="pb-3 pr-4 font-medium">Batch</th>
                      <th className="pb-3 pr-4 font-medium">Farm</th>
                      <th className="pb-3 pr-4 font-medium">Quantity</th>
                      <th className="pb-3 pr-4 font-medium">Harvest Date</th>
                      <th className="pb-3 pr-4 font-medium">Total</th>
                      <th className="pb-3 pr-4 font-medium">Status</th>
                      <th className="pb-3 font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {visibleOrders.map((order) => {
                      const batch = batchById.get(batchIdOf(order) ?? "");
                      return (
                        <tr key={order._id}>
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-3">
                              <BatchThumb
                                imageUrl={batch?.imageUrl}
                                title={order.batchTitle}
                              />
                              <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                                  {order.cropName}
                                </p>
                                <p className="font-medium">{order.batchTitle}</p>
                                <p className="text-xs text-text-muted">
                                  {order.createdAt
                                    ? formatDate(order.createdAt)
                                    : "—"}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-xs">
                            {batch?.farmName || order.operatorName}
                          </td>
                          <td className="py-3 pr-4">
                            {formatWeight(order.quantityKg)}
                          </td>
                          <td className="py-3 pr-4 text-xs">
                            {batch?.harvestDate
                              ? formatDate(batch.harvestDate)
                              : "—"}
                          </td>
                          <td className="py-3 pr-4 font-medium">
                            {formatCurrency(order.totalAmount)}
                          </td>
                          <td className="py-3 pr-4">
                            <div className="flex flex-wrap gap-1.5">
                              {orderBadge(order)}
                              {paymentBadge(order)}
                            </div>
                          </td>
                          <td className="py-3">{payButton(order)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
