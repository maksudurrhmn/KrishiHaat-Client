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
import type { Order } from "@/types";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Info,
  RefreshCw,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

function OrderDetails({ order }: { order: Order }) {
  return (
    <>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <StatusBadge kind="order" value={order.status} />
        <StatusBadge kind="payment" value={order.paymentStatus} />
      </div>
      <dl className="mt-6 grid gap-4 rounded-xl border border-border-subtle bg-background p-4 text-left text-sm sm:grid-cols-2">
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
          <dt className="text-xs text-text-muted">Amount</dt>
          <dd className="mt-0.5 text-base font-semibold text-primary">{formatCurrency(order.totalAmount)}</dd>
        </div>
      </dl>
    </>
  );
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const queryClient = useQueryClient();
  const verificationQuery = useCheckoutSessionVerification(sessionId);
  const { payingOrderId, payError, handlePayOrder } = useBuyerOrderPayment();

  const verification = verificationQuery.data;
  const state = verification?.state;

  useEffect(() => {
    if (state === "paid") {
      void queryClient.invalidateQueries({ queryKey: ["buyer", "orders"] });
      void queryClient.invalidateQueries({ queryKey: ["buyer", "summary"] });
    }
  }, [state, queryClient]);

  if (!sessionId) {
    return (
      <section className="rounded-xl border border-border-subtle bg-surface p-6 text-center shadow-2xs sm:p-8">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-surface-hover text-text-muted">
          <Info className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-xl font-bold text-text-main sm:text-2xl">No payment session to verify</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-text-muted">
          This page verifies a Stripe checkout session. If you completed a payment, you can confirm its current status in My Orders.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink href="/dashboard/user/orders" variant="primary">My Orders</ButtonLink>
          <ButtonLink href="/harvests" variant="outline">Explore Harvest</ButtonLink>
        </div>
      </section>
    );
  }

  if (verificationQuery.isLoading) {
    return <LoadingBlock label="Verifying your payment with our server..." />;
  }

  if (!verification) {
    return (
      <section className="rounded-xl border border-border-subtle bg-surface p-6 text-center shadow-2xs sm:p-8">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertCircle className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-xl font-bold text-text-main sm:text-2xl">Could not verify payment yet</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-text-muted">
          We could not confirm a payment status with our server. Never rely on the browser redirect alone — check your order status in My Orders before paying again.
        </p>
        <div className="mx-auto mt-4 max-w-lg rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive" role="alert">
          {getErrorMessage(verificationQuery.error)}
        </div>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
          <Button
            variant="primary"
            isLoading={verificationQuery.isFetching}
            onClick={() => void verificationQuery.refetch()}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            Retry verification
          </Button>
          <ButtonLink href="/dashboard/user/orders" variant="outline">My Orders</ButtonLink>
          <ButtonLink href="/harvests" variant="outline">Explore Harvest</ButtonLink>
        </div>
      </section>
    );
  }

  if (state === "paid") {
    return (
      <section className="rounded-xl border border-border-subtle bg-surface p-6 text-center shadow-2xs sm:p-8">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent-light text-accent">
          <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
        </span>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-accent">Payment verified</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-text-main">Payment successful</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-text-muted">
          Your payment has been verified by our server and your harvest pre-order is confirmed.
        </p>
        <OrderDetails order={verification.order} />
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink href="/dashboard/user/orders" variant="primary" rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
            My Orders
          </ButtonLink>
          <ButtonLink href="/harvests" variant="outline">Explore Harvest</ButtonLink>
        </div>
      </section>
    );
  }

  if (state === "refund_pending") {
    return (
      <section className="rounded-xl border border-border-subtle bg-surface p-6 text-center shadow-2xs sm:p-8">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-surface-hover text-text-muted">
          <AlertCircle className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-xl font-bold text-text-main sm:text-2xl">Payment received — refund pending</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-text-muted">
          A payment was received for this checkout, but the order can no longer be fulfilled (it may have been cancelled or stock became unavailable). It is marked as refund pending — please do not pay again for this order.
        </p>
        <OrderDetails order={verification.order} />
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink href="/dashboard/user/orders" variant="primary">My Orders</ButtonLink>
          <ButtonLink href="/harvests" variant="outline">Explore Harvest</ButtonLink>
        </div>
      </section>
    );
  }

  const order = verification.order;
  const canRetry = order.status === "pending" && order.paymentStatus === "unpaid";

  return (
    <section className="rounded-xl border border-border-subtle bg-surface p-6 text-center shadow-2xs sm:p-8">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-surface-hover text-text-muted">
        <Clock className="h-7 w-7" aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-xl font-bold text-text-main sm:text-2xl">
        {state === "processing" ? "Payment confirmation in progress" : "Payment not completed yet"}
      </h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-text-muted">
        {state === "processing"
          ? "The payment provider is still processing this payment and our server has not confirmed it as paid yet. Please do not pay again — check the status again shortly or view My Orders."
          : "Our server has not recorded a completed payment for this checkout session. If you closed or cancelled Stripe Checkout, no payment was taken."}
      </p>
      <OrderDetails order={order} />

      {payError && (
        <div role="alert" className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-left text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{payError}</span>
        </div>
      )}

      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
        {state === "processing" ? (
          <Button
            variant="primary"
            isLoading={verificationQuery.isFetching}
            onClick={() => void verificationQuery.refetch()}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            Check status again
          </Button>
        ) : canRetry ? (
          <Button
            variant="primary"
            isLoading={payingOrderId === order._id}
            onClick={() => void handlePayOrder(order._id)}
          >
            Retry payment
          </Button>
        ) : null}
        <ButtonLink href="/dashboard/user/orders" variant={canRetry ? "outline" : "primary"}>My Orders</ButtonLink>
        <ButtonLink href="/harvests" variant="outline">Explore Harvest</ButtonLink>
      </div>
    </section>
  );
}

export default function PaymentSuccessPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <Suspense fallback={<LoadingBlock label="Loading payment details..." />}>
        <PaymentSuccessContent />
      </Suspense>
    </div>
  );
}
