"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  canCancelOrder,
  cancelOrderError,
  cancelOrderRequest,
} from "@/components/features/dashboard/order-cancel";
import {
  ConfirmDialog,
  StatusBadge,
} from "@/components/features/dashboard/dashboard-ui";
import {
  useOperatorAccess,
  useOperatorOrders,
  useOperatorSummary,
} from "@/components/features/dashboard/operator-data";
import { OperatorVerificationBanner } from "@/components/features/dashboard/operator-verification-banner";
import { Button } from "@/components/ui";
import { apiClient } from "@/lib/api/client";
import {
  formatCurrency,
  formatDate,
  formatWeight,
  getErrorMessage,
} from "@/lib/utils";
import type { Order } from "@/types";
import { AlertCircle, CheckCircle2, RefreshCw, Truck, X } from "lucide-react";
import { useRef, useState } from "react";

export default function OperatorOrdersPage() {
  const { isOperator, canMutate } = useOperatorAccess();
  const queryClient = useQueryClient();
  const ordersQuery = useOperatorOrders(isOperator);
  const summaryQuery = useOperatorSummary(isOperator);
  const orders = ordersQuery.data ?? [];

  const [busyId, setBusyId] = useState<string | null>(null);
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["operator", "orders"] }),
      queryClient.invalidateQueries({ queryKey: ["operator", "summary"] }),
    ]);
  };

  const handleOrderStatus = async (
    order: Order,
    status: "dispatched" | "delivered",
  ) => {
    if (!canMutate || submittingRef.current) return;
    submittingRef.current = true;
    setBusyId(order._id);
    setActionError(null);
    setSuccessMessage(null);
    try {
      await apiClient.patch<Order>(
        `/api/orders/${order._id}/status`,
        { status },
        { authenticated: true },
      );
      await refresh();
      setSuccessMessage(
        status === "dispatched"
          ? "Order marked as dispatched."
          : "Order marked as delivered.",
      );
    } catch (error) {
      setActionError(getErrorMessage(error));
      void ordersQuery.refetch();
    } finally {
      submittingRef.current = false;
      setBusyId(null);
    }
  };

  const handleCancel = async (order: Order) => {
    if (
      !canMutate ||
      submittingRef.current ||
      !canCancelOrder(order, "operator")
    )
      return;
    submittingRef.current = true;
    setBusyId(order._id);
    setActionError(null);
    setSuccessMessage(null);
    try {
      await cancelOrderRequest(order._id);
      await refresh();
      setSuccessMessage("Order cancelled successfully.");
    } catch (error) {
      setActionError(cancelOrderError(error));
      void ordersQuery.refetch();
    } finally {
      submittingRef.current = false;
      setBusyId(null);
      setOrderToCancel(null);
    }
  };

  return (
    <div className="space-y-6">
      <OperatorVerificationBanner />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
            Operator
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-text-main">
            Orders
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Fulfill paid orders and cancel eligible orders before delivery.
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
            Total revenue
          </p>
          <p className="mt-2 text-2xl font-bold text-primary">
            {formatCurrency(summaryQuery.data?.totalRevenue ?? 0)}
          </p>
          <p className="mt-1 text-xs text-text-muted">
            Calculated from your paid orders only.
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

      {(actionError || successMessage) && (
        <div
          role={actionError ? "alert" : "status"}
          className={`flex items-start gap-2 rounded-xl border p-4 text-sm ${actionError ? "border-destructive/30 bg-destructive/10 text-destructive" : "border-accent/30 bg-accent-light text-accent"}`}
        >
          {actionError ? (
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
          <span className="flex-1">{actionError ?? successMessage}</span>
          <button
            type="button"
            onClick={() => {
              setActionError(null);
              setSuccessMessage(null);
            }}
            aria-label="Dismiss message"
            className="shrink-0"
          >
            <X className="h-4 w-4 cursor-pointer" aria-hidden="true" />
          </button>
        </div>
      )}

      {ordersQuery.isLoading ? (
        <p
          className="rounded-xl border border-border-subtle bg-surface py-12 text-center text-sm text-text-muted"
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
        <div className="rounded-xl border border-border-subtle bg-surface py-12 text-center">
          <p className="text-sm font-medium text-text-main">
            No orders received yet
          </p>
          <p className="mt-1 text-sm text-text-muted">
            Pre-orders for your batches will show up here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const canDispatch =
              canMutate &&
              order.paymentStatus === "paid" &&
              order.status === "confirmed";
            const canDeliver =
              canMutate &&
              order.paymentStatus === "paid" &&
              order.status === "dispatched";
            const canCancel = canMutate && canCancelOrder(order, "operator");
            return (
              <article
                key={order._id}
                className="rounded-xl border border-border-subtle bg-surface p-5 shadow-2xs"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                      {order.cropName} · {order.batchTitle}
                    </p>
                    <p className="mt-1 text-sm font-medium text-text-main">
                      Ref: {order.tranId}
                    </p>
                    {order.createdAt ? (
                      <p className="text-xs text-text-muted">
                        Placed {formatDate(order.createdAt)}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge kind="payment" value={order.paymentStatus} />
                    <StatusBadge kind="order" value={order.status} />
                  </div>
                </div>

                <dl className="mt-4 grid gap-3 rounded-lg border border-border-subtle bg-background p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <dt className="text-xs text-text-muted">Buyer</dt>
                    <dd className="font-medium text-text-main">
                      {order.buyerName}
                    </dd>
                    <dd className="text-xs text-text-muted">
                      {order.buyerPhone}
                    </dd>
                    <dd className="text-xs text-text-muted">
                      {order.buyerEmail}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-text-muted">Delivery</dt>
                    <dd className="font-medium text-text-main">
                      {order.deliveryDistrict}
                    </dd>
                    <dd className="text-xs text-text-muted">
                      {order.deliveryAddress}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-text-muted">Quantity</dt>
                    <dd className="font-medium text-text-main">
                      {formatWeight(order.quantityKg)}
                    </dd>
                    <dd className="text-xs text-text-muted">
                      {formatCurrency(order.pricePerKg)} / kg
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-text-muted">Total</dt>
                    <dd className="text-base font-semibold text-primary">
                      {formatCurrency(order.totalAmount)}
                    </dd>
                    <dd className="text-xs text-text-muted">
                      Delivery {formatCurrency(order.deliveryCharge)}
                    </dd>
                  </div>
                </dl>

                {(canDispatch || canDeliver || canCancel) && (
                  <div className="mt-4 flex flex-wrap justify-end gap-2">
                    {canCancel ? (
                      <Button
                        variant="outline"
                        size="sm"
                        isLoading={busyId === order._id}
                        onClick={() => {
                          setActionError(null);
                          setSuccessMessage(null);
                          setOrderToCancel(order);
                        }}
                      >
                        Cancel order
                      </Button>
                    ) : null}
                    {canDispatch || canDeliver ? (
                      <Button
                        variant="primary"
                        size="sm"
                        isLoading={busyId === order._id}
                        onClick={() =>
                          void handleOrderStatus(
                            order,
                            canDispatch ? "dispatched" : "delivered",
                          )
                        }
                        leftIcon={
                          <Truck className="h-4 w-4" aria-hidden="true" />
                        }
                      >
                        {canDispatch ? "Dispatch" : "Mark delivered"}
                      </Button>
                    ) : null}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {orderToCancel && (
        <ConfirmDialog
          title={`Cancel order ${orderToCancel.tranId}?`}
          description={
            <>
              Are you sure you want to cancel{" "}
              <span className="font-semibold text-text-main">
                {orderToCancel.batchTitle}
              </span>{" "}
              for {orderToCancel.buyerName} (Ref {orderToCancel.tranId},{" "}
              {formatCurrency(orderToCancel.totalAmount)})?
              {orderToCancel.paymentStatus === "paid"
                ? " This paid order will be marked refund pending and stock will be restored."
                : " This unpaid order will be cancelled."}
            </>
          }
          confirmLabel="Confirm Cancellation"
          cancelLabel="Cancel"
          isLoading={busyId === orderToCancel._id}
          onConfirm={() => void handleCancel(orderToCancel)}
          onCancel={() => setOrderToCancel(null)}
        />
      )}
    </div>
  );
}
