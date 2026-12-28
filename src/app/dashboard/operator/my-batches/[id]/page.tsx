"use client";

import {
  getErrorMessage,
  ORDER_STATUS_STYLES,
  PAYMENT_STATUS_STYLES,
  useOperatorAccess,
  useOperatorOrders,
} from "@/components/features/dashboard/operator-data";
import { OperatorVerificationBanner } from "@/components/features/dashboard/operator-verification-banner";
import { Badge, Button, ButtonLink } from "@/components/ui";
import { apiClient } from "@/lib/api/client";
import { formatCurrency, formatDate, formatWeight } from "@/lib/utils";
import type { Batch } from "@/types";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, ArrowLeft, RefreshCw } from "lucide-react";
import Image from "next/image";
import { useParams } from "next/navigation";

export default function OperatorBatchDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { isOperator } = useOperatorAccess();
  const batchQuery = useQuery({
    queryKey: ["batch", id],
    queryFn: async () => {
      const response = await apiClient.get<Batch>(`/api/batches/${id}`);
      return response.data ?? null;
    },
    enabled: Boolean(id),
  });
  const ordersQuery = useOperatorOrders(isOperator);

  const batch = batchQuery.data;
  const relatedOrders = (ordersQuery.data ?? []).filter(
    (order) => typeof order.batchId === "string" && order.batchId === id,
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <OperatorVerificationBanner />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <ButtonLink
          href="/dashboard/operator/my-batches"
          variant="outline"
          size="sm"
          leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
        >
          Back to My Batches
        </ButtonLink>
      </div>

      {batchQuery.isLoading ? (
        <p
          className="rounded-2xl border border-border-subtle bg-surface py-12 text-center text-sm text-text-muted"
          role="status"
        >
          Loading batch details...
        </p>
      ) : batchQuery.error ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-6 text-center text-sm text-destructive">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
          <p>{getErrorMessage(batchQuery.error)}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void batchQuery.refetch()}
          >
            Retry
          </Button>
        </div>
      ) : !batch ? (
        <div className="rounded-2xl border border-border-subtle bg-surface py-12 text-center text-sm text-text-muted">
          Batch not found.
        </div>
      ) : (
        <>
          <div className="overflow-hidden rounded-2xl border border-border-subtle bg-surface">
            <div className="flex flex-col sm:flex-row">
              <div className="relative h-48 w-full shrink-0 bg-surface-hover sm:h-auto sm:w-56">
                {batch.imageUrl ? (
                  <Image
                    src={batch.imageUrl}
                    alt={batch.title}
                    fill
                    unoptimized
                    sizes="(min-width: 640px) 224px, 100vw"
                    className="object-cover"
                  />
                ) : null}
              </div>
              <div className="flex-1 p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="accent">
                    {batch.cropName} · {batch.district}
                  </Badge>
                  <Badge
                    variant={
                      batch.status === "open"
                        ? "accent"
                        : batch.status === "cancelled"
                          ? "destructive"
                          : "primary"
                    }
                  >
                    {batch.status}
                  </Badge>
                </div>
                <h1 className="mt-3 text-2xl font-bold tracking-tight text-text-main">
                  {batch.title}
                </h1>
                <p className="mt-2 text-sm text-text-muted">
                  {batch.description}
                </p>
              </div>
            </div>

            <dl className="grid gap-3 border-t border-border-subtle p-6 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="text-xs text-text-muted">Price / kg</dt>
                <dd className="font-semibold">
                  {formatCurrency(batch.pricePerKg)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Available / Total</dt>
                <dd className="font-semibold">
                  {formatWeight(batch.availableKg)} / {formatWeight(batch.totalKg)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Min order</dt>
                <dd className="font-semibold">{batch.minOrderKg} kg</dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Delivery charge / kg</dt>
                <dd className="font-semibold">
                  {formatCurrency(batch.deliveryCharge)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Harvest date</dt>
                <dd className="font-semibold">
                  {formatDate(batch.harvestDate)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Farm</dt>
                <dd className="font-semibold">
                  {batch.farmName || "Not specified"}
                </dd>
              </div>
            </dl>
          </div>

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-text-main">
                  Related Orders
                </h2>
                <p className="text-sm text-text-muted">
                  Orders placed for this batch from your operator orders.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                isLoading={ordersQuery.isFetching}
                onClick={() => void ordersQuery.refetch()}
                leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
              >
                Refresh Orders
              </Button>
            </div>

            {ordersQuery.isLoading ? (
              <p
                className="rounded-xl border border-border-subtle bg-surface py-8 text-center text-sm text-text-muted"
                role="status"
              >
                Loading orders...
              </p>
            ) : ordersQuery.error ? (
              <div className="flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-sm text-destructive">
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
            ) : relatedOrders.length === 0 ? (
              <div className="rounded-xl border border-border-subtle bg-surface py-10 text-center text-sm text-text-muted">
                No orders for this batch yet.
              </div>
            ) : (
              <div className="space-y-3">
                {relatedOrders.map((order) => (
                  <article
                    key={order._id}
                    className="rounded-xl border border-border-subtle bg-surface p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium">
                          Ref: {order.tranId}
                        </p>
                        <p className="text-xs text-text-muted">
                          {order.buyerName} · {order.buyerEmail}
                        </p>
                        {order.createdAt && (
                          <p className="text-xs text-text-muted">
                            Placed {formatDate(order.createdAt)}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Badge variant={PAYMENT_STATUS_STYLES[order.paymentStatus]}>
                          {order.paymentStatus.replace("_", " ")}
                        </Badge>
                        <Badge variant={ORDER_STATUS_STYLES[order.status]}>
                          {order.status}
                        </Badge>
                      </div>
                    </div>
                    <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-xs">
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
                        <dt className="text-text-muted">Delivery</dt>
                        <dd className="font-semibold">
                          {order.deliveryDistrict}
                        </dd>
                      </div>
                    </dl>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
