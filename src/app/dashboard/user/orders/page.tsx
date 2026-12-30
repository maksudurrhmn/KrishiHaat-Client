"use client";

import {
  useBuyerOrderPayment,
  useBuyerOrders,
  useBuyerSummary,
} from "@/components/features/dashboard/buyer-orders-query";
import { batchQueryOptions } from "@/components/features/dashboard/dashboard-shared";
import {
  canCancelOrder,
  cancelOrderError,
  cancelOrderRequest,
} from "@/components/features/dashboard/order-cancel";
import {
  ConfirmDialog,
  StatusBadge,
} from "@/components/features/dashboard/dashboard-ui";
import { Button, ButtonLink } from "@/components/ui";
import {
  formatCurrency,
  formatDate,
  formatWeight,
  getErrorMessage,
} from "@/lib/utils";
import type { Batch, Order } from "@/types";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  MapPin,
  RefreshCw,
  Sprout,
  X,
} from "lucide-react";
import Image from "next/image";
import { useMemo, useRef, useState } from "react";

const FILTERS = [
  "all",
  "pending",
  "confirmed",
  "dispatched",
  "delivered",
  "cancelled",
  "failed",
] as const;
type StatusFilter = (typeof FILTERS)[number];

function batchIdOf(order: Order): string | null {
  return typeof order.batchId === "string"
    ? order.batchId
    : (order.batchId?._id ?? null);
}

function BatchThumb({ imageUrl, title }: { imageUrl?: string; title: string }) {
  return (
    <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-border-subtle bg-surface-hover">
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
  const queryClient = useQueryClient();
  const ordersQuery = useBuyerOrders();
  const summaryQuery = useBuyerSummary();
  const { payingOrderId, payError, handlePayOrder } = useBuyerOrderPayment();
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const submittingRef = useRef(false);
  const orders = useMemo(() => ordersQuery.data ?? [], [ordersQuery.data]);

  const batchIds = useMemo(
    () =>
      Array.from(
        new Set(
          orders.map(batchIdOf).filter((id): id is string => Boolean(id)),
        ),
      ),
    [orders],
  );
  const batchQueries = useQueries({
    queries: batchIds.map((id) => batchQueryOptions(id)),
  });
  const batchById = useMemo(
    () =>
      new Map<string, Batch>(
        batchQueries.flatMap((q, i) =>
          q.data ? [[batchIds[i], q.data] as const] : [],
        ),
      ),
    [batchIds, batchQueries],
  );

  const visibleOrders =
    filter === "all" ? orders : orders.filter((o) => o.status === filter);

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["buyer", "orders"] }),
      queryClient.invalidateQueries({ queryKey: ["buyer", "summary"] }),
    ]);
  };

  const handleCancel = async (order: Order) => {
    if (submittingRef.current || !canCancelOrder(order, "user")) return;
    submittingRef.current = true;
    setCancellingId(order._id);
    setActionError(null);
    setActionSuccess(null);
    try {
      await cancelOrderRequest(order._id);
      await refresh();
      setActionSuccess("Order cancelled successfully.");
    } catch (error) {
      setActionError(cancelOrderError(error));
      void ordersQuery.refetch();
    } finally {
      submittingRef.current = false;
      setCancellingId(null);
      setOrderToCancel(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
            Buyer
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-text-main">
            My Orders
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Track order status, complete payment, or cancel eligible orders.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          isLoading={ordersQuery.isFetching || summaryQuery.isFetching}
          onClick={() => void refresh()}
          leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
        >
          Refresh
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border-subtle bg-surface p-5 shadow-2xs">
          <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
            Total spent
          </p>
          <p className="mt-2 text-2xl font-bold text-primary">
            {formatCurrency(summaryQuery.data?.totalSpent ?? 0)}
          </p>
          <p className="mt-1 text-xs text-text-muted">
            Calculated from paid orders only.
          </p>
        </div>
        <div className="rounded-xl border border-border-subtle bg-surface p-5 shadow-2xs">
          <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
            Paid orders
          </p>
          <p className="mt-2 text-2xl font-bold text-primary">
            {summaryQuery.data?.paidOrders ?? 0}
          </p>
          <p className="mt-1 text-xs text-text-muted">
            Orders with successful payment.
          </p>
        </div>
      </div>

      {(payError || actionError || actionSuccess) && (
        <div
          role={payError || actionError ? "alert" : "status"}
          className={`flex items-start gap-2 rounded-xl border p-4 text-sm ${payError || actionError ? "border-destructive/30 bg-destructive/10 text-destructive" : "border-accent/30 bg-accent-light text-accent"}`}
        >
          {payError || actionError ? (
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
          ) : (
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
          )}
          <span className="flex-1">
            {payError || actionError || actionSuccess}
          </span>
          <button
            type="button"
            onClick={() => {
              setActionError(null);
              setActionSuccess(null);
            }}
            aria-label="Dismiss"
            className="shrink-0"
          >
            <X className="h-4 w-4 cursor-pointer" aria-hidden="true" />
          </button>
        </div>
      )}

      <section className="rounded-xl border border-border-subtle bg-surface p-5 shadow-2xs sm:p-6">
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
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${filter === status ? "bg-primary text-primary-foreground" : "bg-background text-text-muted hover:bg-surface-hover hover:text-text-main"}`}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {ordersQuery.isLoading ? (
            <p
              className="py-10 text-center text-sm text-text-muted"
              role="status"
            >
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
              <p className="text-sm font-medium text-text-main">
                No orders yet
              </p>
              <p className="mt-1 text-sm text-text-muted">
                Your harvest pre-orders will appear here.
              </p>
              <ButtonLink
                href="/harvests"
                variant="primary"
                size="sm"
                className="mt-4"
              >
                Explore harvests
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
                Show all orders
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleOrders.map((order) => {
                const batch = batchById.get(batchIdOf(order) ?? "");
                const canPay =
                  order.status === "pending" &&
                  order.paymentStatus === "unpaid";
                const canCancel = canCancelOrder(order, "user");
                return (
                  <article
                    key={order._id}
                    className="rounded-xl border border-border-subtle bg-background p-4 sm:p-5"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="flex min-w-0 items-start gap-3">
                        <BatchThumb
                          imageUrl={batch?.imageUrl}
                          title={order.batchTitle}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                            {order.cropName}
                          </p>
                          <h2 className="mt-0.5 text-base font-semibold text-text-main">
                            {order.batchTitle}
                          </h2>
                          <p className="text-xs text-text-muted">
                            {batch?.farmName || order.operatorName} · Ref{" "}
                            {order.tranId}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge kind="order" value={order.status} />
                        <StatusBadge
                          kind="payment"
                          value={order.paymentStatus}
                        />
                      </div>
                    </div>

                    <dl className="mt-4 grid gap-3 rounded-lg border border-border-subtle bg-surface p-4 text-sm sm:grid-cols-2 xl:grid-cols-4">
                      <div>
                        <dt className="text-xs text-text-muted">Quantity</dt>
                        <dd className="font-medium text-text-main">
                          {formatWeight(order.quantityKg)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-text-muted">Total</dt>
                        <dd className="font-medium text-text-main">
                          {formatCurrency(order.totalAmount)}
                        </dd>
                        <dd className="text-xs text-text-muted">
                          Delivery {formatCurrency(order.deliveryCharge)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-text-muted">
                          Harvest date
                        </dt>
                        <dd className="font-medium text-text-main">
                          {batch?.harvestDate
                            ? formatDate(batch.harvestDate)
                            : "—"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-text-muted">Ordered on</dt>
                        <dd className="font-medium text-text-main">
                          {order.createdAt ? formatDate(order.createdAt) : "—"}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-4 flex flex-col gap-3 border-t border-border-subtle pt-4 sm:flex-row sm:items-end sm:justify-between">
                      <p className="flex items-center gap-2 text-sm text-text-muted">
                        <MapPin
                          className="h-4 w-4 text-accent"
                          aria-hidden="true"
                        />
                        <span>
                          {order.deliveryDistrict}
                          {order.deliveryAddress
                            ? ` · ${order.deliveryAddress}`
                            : ""}
                        </span>
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {canPay ? (
                          <Button
                            variant="primary"
                            size="sm"
                            isLoading={payingOrderId === order._id}
                            onClick={() => void handlePayOrder(order._id)}
                          >
                            Pay now
                          </Button>
                        ) : null}
                        {canCancel ? (
                          <Button
                            variant="outline"
                            size="sm"
                            isLoading={cancellingId === order._id}
                            onClick={() => {
                              setActionError(null);
                              setActionSuccess(null);
                              setOrderToCancel(order);
                            }}
                          >
                            Cancel order
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {orderToCancel && (
        <ConfirmDialog
          title={`Cancel order ${orderToCancel.tranId}?`}
          description={
            <>
              Are you sure you want to cancel{" "}
              <span className="font-semibold text-text-main">
                {orderToCancel.batchTitle}
              </span>{" "}
              (Ref {orderToCancel.tranId},{" "}
              {formatCurrency(orderToCancel.totalAmount)})?
              {orderToCancel.paymentStatus === "paid"
                ? " This paid order will be marked refund pending and stock will be restored."
                : " This unpaid order will be cancelled."}
            </>
          }
          confirmLabel="Confirm Cancellation"
          cancelLabel="Cancel"
          isLoading={cancellingId === orderToCancel._id}
          onConfirm={() => void handleCancel(orderToCancel)}
          onCancel={() => setOrderToCancel(null)}
        />
      )}
    </div>
  );
}
