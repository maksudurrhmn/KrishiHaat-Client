"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { formatCurrency, formatDate, formatWeight } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { Badge, Button, ButtonLink, Container } from "@/components/ui";
import { AlertCircle, LogOut, MapPin, RefreshCw, Sprout } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Order, OrderPaymentStatus, OrderStatus } from "@/types";

const getErrorMessage = (error: unknown): string =>
  error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";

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

export default function BuyerDashboardPage() {
  const { user, isAuthPending, isAuthenticated, signOut } = useAuth();
  const router = useRouter();
  const submittingRef = useRef(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [payError, setPayError] = useState<string | null>(null);

  const ordersQuery = useQuery({
    queryKey: ["buyer", "orders"],
    queryFn: async () => {
      const response = await apiClient.get<Order[]>("/api/orders/my", {
        authenticated: true,
      });
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: isAuthenticated && user?.role === "user",
  });

  const orders = useMemo(() => ordersQuery.data ?? [], [ordersQuery.data]);
  const ordersLoading = ordersQuery.isLoading;
  const ordersError = ordersQuery.error
    ? getErrorMessage(ordersQuery.error)
    : null;

  useEffect(() => {
    if (isAuthPending || !isAuthenticated || !user) return;
    if (user.role !== "user") {
      router.replace(user.role === "operator" ? "/operator" : "/admin");
    }
  }, [isAuthPending, isAuthenticated, router, user]);

  const handleSignOut = async () => {
    try {
      setIsSigningOut(true);
      await signOut();
      router.replace("/login");
    } catch {
      setIsSigningOut(false);
    }
  };

  const startStripeCheckout = async (orderId: string) => {
    const response = await apiClient.post<{ checkoutUrl: string }>(
      "/api/payments/create-checkout-session",
      { orderId },
      { authenticated: true },
    );
    if (!response.data?.checkoutUrl)
      throw new Error("Stripe checkout URL was not returned.");
    window.location.assign(response.data.checkoutUrl);
  };

  const handlePayOrder = async (orderId: string) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPayingOrderId(orderId);
    setPayError(null);
    try {
      await startStripeCheckout(orderId);
    } catch (error) {
      setPayError(getErrorMessage(error));
    } finally {
      submittingRef.current = false;
      setPayingOrderId(null);
    }
  };

  if (isAuthPending || !user || user.role !== "user") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <span className="text-sm text-text-muted" role="status">
          Loading dashboard...
        </span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-text-main">
      <header className="border-b border-border-subtle bg-surface">
        <Container className="flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <Sprout className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-semibold tracking-tight text-text-main">
              Krishi<span className="text-accent">Haat</span>
            </span>
            <span className="hidden rounded-md bg-accent-light px-2.5 py-1 text-xs font-semibold text-accent sm:inline-block">
              Buyer Dashboard
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-text-main">{user.name}</p>
              <p className="text-xs text-text-muted">{user.email}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              isLoading={isSigningOut}
              onClick={handleSignOut}
              leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
            >
              Sign Out
            </Button>
          </div>
        </Container>
      </header>

      <main className="py-8 sm:py-10">
        <Container className="space-y-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-text-main">
                Welcome back, {user.name.split(" ")[0]}
              </h1>
              <p className="mt-1 text-sm text-text-muted">
                Track your pre-orders and payment status. To place a new order,
                browse the public harvest marketplace.
              </p>
            </div>
            <ButtonLink href="/harvests" variant="primary" size="md">
              Browse Harvests
            </ButtonLink>
          </div>

          <section className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-border-subtle bg-surface p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
                Account
              </p>
              <p className="mt-2 text-sm font-semibold text-text-main">
                {user.name}
              </p>
              <p className="text-sm text-text-muted">{user.email}</p>
            </div>
            <div className="rounded-2xl border border-border-subtle bg-surface p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
                Delivery contact
              </p>
              <p className="mt-2 text-sm text-text-main">
                {user.phone || "No phone saved"}
              </p>
              <p className="text-sm text-text-muted">
                {[user.district, user.address].filter(Boolean).join(", ") ||
                  "No delivery address saved"}
              </p>
            </div>
            <div className="rounded-2xl border border-border-subtle bg-surface p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
                Orders
              </p>
              <p className="mt-2 text-2xl font-semibold text-text-main">
                {orders.length}
              </p>
              <p className="text-sm text-text-muted">Total pre-orders placed</p>
            </div>
          </section>

          <section
            id="orders"
            className="rounded-2xl border border-border-subtle bg-surface p-6"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-text-main">
                  My Orders
                </h2>
                <p className="mt-1 text-sm text-text-muted">
                  Order and payment status shown here is confirmed by the
                  server, including Stripe webhook updates.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                isLoading={ordersLoading}
                onClick={() => void ordersQuery.refetch()}
                leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
              >
                Refresh
              </Button>
            </div>

            {payError && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle
                  className="h-4 w-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{payError}</span>
              </div>
            )}

            {ordersError && (
              <div className="mt-6 flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center text-sm text-destructive">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
                <p>{ordersError}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void ordersQuery.refetch()}
                >
                  Retry
                </Button>
              </div>
            )}

            {!ordersLoading && !ordersError && orders.length === 0 && (
              <div className="mt-6 rounded-xl border border-border-subtle bg-background p-8 text-center">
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
            )}

            {!ordersError && orders.length > 0 && (
              <div className="mt-6 space-y-4">
                {orders.map((order) => (
                  <article
                    key={order._id}
                    className="rounded-xl border border-border-subtle bg-background p-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                          {order.cropName}
                          {order.createdAt
                            ? ` · ${formatDate(order.createdAt)}`
                            : ""}
                        </p>
                        <h3 className="mt-1 text-base font-semibold text-text-main">
                          {order.batchTitle}
                        </h3>
                        <p className="mt-1 text-sm text-text-muted">
                          {formatWeight(order.quantityKg)} ×{" "}
                          {formatCurrency(order.pricePerKg)} · Delivery{" "}
                          {formatCurrency(order.deliveryCharge)}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={
                            ORDER_STATUS_STYLES[order.status] ?? "neutral"
                          }
                        >
                          Order: {order.status}
                        </Badge>
                        <Badge
                          variant={
                            PAYMENT_STATUS_STYLES[order.paymentStatus] ??
                            "neutral"
                          }
                        >
                          Payment: {order.paymentStatus}
                        </Badge>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-col gap-3 border-t border-border-subtle pt-4 text-sm sm:flex-row sm:items-end sm:justify-between">
                      <div className="space-y-1 text-text-muted">
                        <p className="flex items-center gap-2">
                          <MapPin
                            className="h-4 w-4 text-accent"
                            aria-hidden="true"
                          />
                          {order.deliveryDistrict}
                          {order.deliveryAddress
                            ? ` · ${order.deliveryAddress}`
                            : ""}
                        </p>
                        <p className="font-medium text-text-main">
                          Total: {formatCurrency(order.totalAmount)}
                        </p>
                      </div>
                      {order.status === "pending" &&
                        order.paymentStatus === "unpaid" && (
                          <Button
                            variant="primary"
                            size="sm"
                            isLoading={payingOrderId === order._id}
                            onClick={() => void handlePayOrder(order._id)}
                          >
                            Pay Now
                          </Button>
                        )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </Container>
      </main>
    </div>
  );
}
