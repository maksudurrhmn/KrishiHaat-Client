"use client";

import {
  useBuyerOrderPayment,
  useCheckoutSessionVerification,
} from "@/components/features/dashboard/buyer-orders-query";
import {
  LoadingBlock,
  StatusBadge,
} from "@/components/features/dashboard/dashboard-ui";
import { Button, ButtonLink } from "@/components/ui";
import { formatCurrency, formatWeight, getErrorMessage } from "@/lib/utils";
import { AlertCircle, RefreshCw, XCircle } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

function PaymentFailedContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const rawSessionId = searchParams.get("session_id");
  const sessionId =
    rawSessionId && rawSessionId.length <= 255 && rawSessionId.startsWith("cs_")
      ? rawSessionId
      : null;
  const verificationQuery = useCheckoutSessionVerification(sessionId);
  const { payingOrderId, payError, handlePayOrder } = useBuyerOrderPayment();

  const verification = verificationQuery.data;
  const order = verification?.order;

  // If the order was actually paid (e.g. webhook confirmed after an earlier cancel),
  // show the verified success page instead.
  useEffect(() => {
    if (verification?.state === "paid" && sessionId) {
      router.replace(`/dashboard/user/payment-success?session_id=${encodeURIComponent(sessionId)}`);
    }
  }, [verification?.state, sessionId, router]);

  if (sessionId && (verificationQuery.isLoading || verification?.state === "paid")) {
    return (
      <div className="mx-auto max-w-2xl">
        <LoadingBlock label="Checking payment status..." />
      </div>
    );
  }

  if (!sessionId) {
    return (
      <div className="mx-auto max-w-2xl">
        <section className="rounded-xl border border-border-subtle bg-surface p-6 text-center shadow-2xs sm:p-8">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <XCircle className="h-8 w-8" aria-hidden="true" />
          </span>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-accent">Buyer payment</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-text-main">Payment cancelled</h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-text-muted">
            Your payment was cancelled and has not been completed. No payment has been recorded for this order — you can retry payment anytime from My Orders.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink href="/dashboard/user/orders" variant="primary">My Orders</ButtonLink>
            <ButtonLink href="/harvests" variant="outline">Explore Harvest</ButtonLink>
          </div>
        </section>
      </div>
    );
  }

  const isRefundPending = verification?.state === "refund_pending";
  const canRetry =
    !isRefundPending &&
    Boolean(order && order.status === "pending" && order.paymentStatus === "unpaid");

  return (
    <div className="mx-auto max-w-2xl">
      <section className="rounded-xl border border-border-subtle bg-surface p-6 text-center shadow-2xs sm:p-8">
        <span className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${isRefundPending ? "bg-surface-hover text-text-muted" : "bg-destructive/10 text-destructive"}`}>
          <XCircle className="h-8 w-8" aria-hidden="true" />
        </span>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-accent">Buyer payment</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-text-main">
          {isRefundPending ? "Payment marked for refund" : "Payment unsuccessful"}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-text-muted">
          {isRefundPending
            ? "A payment was received for an order that could not be fulfilled, so it is marked as refund pending. Please do not pay again for this order."
            : "Your payment was cancelled or did not go through. No successful payment has been recorded for this order."}
        </p>

        {verificationQuery.error && (
          <div className="mt-5 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-left text-sm text-destructive" role="alert">
            <p>{getErrorMessage(verificationQuery.error)}</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2"
              isLoading={verificationQuery.isFetching}
              onClick={() => void verificationQuery.refetch()}
            >
              Check status again
            </Button>
          </div>
        )}

        {order && (
          <>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              <StatusBadge kind="order" value={order.status} />
              <StatusBadge kind="payment" value={order.paymentStatus} />
            </div>
            <dl className="mt-4 grid gap-4 rounded-xl border border-border-subtle bg-background p-4 text-left text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-text-muted">Order reference</dt>
                <dd className="mt-0.5 break-all font-semibold text-text-main">{order.tranId}</dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Crop &amp; harvest batch</dt>
                <dd className="mt-0.5 font-medium text-text-main">{order.cropName}</dd>
                <dd className="text-xs text-text-muted">{order.batchTitle}</dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Quantity</dt>
                <dd className="mt-0.5 font-medium text-text-main">{formatWeight(order.quantityKg)}</dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Total amount</dt>
                <dd className="mt-0.5 text-base font-semibold text-primary">{formatCurrency(order.totalAmount)}</dd>
              </div>
            </dl>
            {!canRetry && !isRefundPending && (
              <p className="mt-3 text-xs text-text-muted">
                This order is no longer awaiting payment and cannot be paid again. You can place a new pre-order from Explore Harvest.
              </p>
            )}
          </>
        )}

        {payError && (
          <div role="alert" className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-left text-sm text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{payError}</span>
          </div>
        )}

        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
          {canRetry && order ? (
            <Button
              variant="primary"
              isLoading={payingOrderId === order._id}
              onClick={() => void handlePayOrder(order._id)}
              leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
            >
              Retry payment
            </Button>
          ) : null}
          <ButtonLink href="/dashboard/user/orders" variant={canRetry ? "outline" : "primary"}>
            My Orders
          </ButtonLink>
          <ButtonLink href="/harvests" variant="outline">Explore Harvest</ButtonLink>
        </div>
      </section>
    </div>
  );
}

export default function PaymentFailedPage() {
  return (
    <Suspense fallback={<LoadingBlock label="Loading payment details..." />}>
      <PaymentFailedContent />
    </Suspense>
  );
}
