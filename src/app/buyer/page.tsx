"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { authClient } from "@/lib/auth/client";
import { formatCurrency, formatDate, formatWeight } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { Badge, Button, Container } from "@/components/ui";
import {
  AlertCircle,
  CalendarDays,
  LogOut,
  MapPin,
  RefreshCw,
  Sprout,
  Store,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import type { Batch, Order, OrderPaymentStatus, OrderStatus } from "@/types";

const getErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : "Something went wrong. Please try again.";

const ORDER_STATUS_STYLES: Record<OrderStatus, "primary" | "accent" | "neutral" | "destructive"> = {
  pending: "neutral",
  confirmed: "accent",
  dispatched: "primary",
  delivered: "primary",
  failed: "destructive",
  cancelled: "destructive",
};

const PAYMENT_STATUS_STYLES: Record<OrderPaymentStatus, "primary" | "accent" | "neutral" | "destructive"> = {
  unpaid: "neutral",
  paid: "accent",
  refund_pending: "destructive",
};

export default function BuyerMarketplacePage() {
  const { user, isAuthPending, isAuthenticated, signOut } = useAuth();
  const router = useRouter();
  const submittingRef = useRef(false);

  const [categoryFilter, setCategoryFilter] = useState("all");
  const [districtFilter, setDistrictFilter] = useState("all");

  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null);
  const [quantityKg, setQuantityKg] = useState("1");
  const [phone, setPhone] = useState("");
  const [district, setDistrict] = useState("");
  const [address, setAddress] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const isBuyer = isAuthenticated && user?.role === "user";

  const batchesQuery = useQuery({
    queryKey: ["batches", "open"],
    queryFn: async () => {
      const response = await apiClient.get<Batch[]>("/api/batches");
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: isBuyer,
  });

  const ordersQuery = useQuery({
    queryKey: ["buyer", "orders"],
    queryFn: async () => {
      const response = await apiClient.get<Order[]>("/api/orders/my", {
        authenticated: true,
      });
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: isBuyer,
  });

  const batches = useMemo(() => batchesQuery.data ?? [], [batchesQuery.data]);
  const batchesLoading = batchesQuery.isLoading;
  const batchesError = batchesQuery.error ? getErrorMessage(batchesQuery.error) : null;
  const orders = useMemo(() => ordersQuery.data ?? [], [ordersQuery.data]);
  const ordersLoading = ordersQuery.isLoading;
  const ordersError = ordersQuery.error ? getErrorMessage(ordersQuery.error) : null;

  useEffect(() => {
    if (isAuthPending || !isAuthenticated || !user) {
      return;
    }

    if (user.role !== "user") {
      router.replace(user.role === "operator" ? "/operator" : "/login");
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

  const categories = useMemo(
    () => Array.from(new Set(batches.map((batch) => batch.category))).sort(),
    [batches],
  );
  const districts = useMemo(
    () => Array.from(new Set(batches.map((batch) => batch.district))).sort(),
    [batches],
  );
  // ponytail: /api/batches has no filter params; client-side filtering over open batches,
  // move to server query params if the catalog grows beyond a single page.
  const visibleBatches = useMemo(
    () =>
      batches.filter(
        (batch) =>
          (categoryFilter === "all" || batch.category === categoryFilter) &&
          (districtFilter === "all" || batch.district === districtFilter),
      ),
    [batches, categoryFilter, districtFilter],
  );

  // The backend only returns open batches with availableKg > 0 and future harvest dates.
  const isBatchOrderable = (batch: Batch): boolean =>
    batch.status === "open" && batch.availableKg > 0;

  const openCheckout = (batch: Batch) => {
    setSelectedBatch(batch);
    setQuantityKg(String(batch.minOrderKg));
    setPhone(user?.phone ?? "");
    setDistrict(user?.district ?? "");
    setAddress(user?.address ?? "");
    setFormError(null);
  };

  const startStripeCheckout = async (orderId: string) => {
    const response = await apiClient.post<{ checkoutUrl: string }>(
      "/api/payments/create-checkout-session",
      { orderId },
      { authenticated: true },
    );

    if (!response.data?.checkoutUrl) {
      throw new Error("Stripe checkout URL was not returned.");
    }

    window.location.assign(response.data.checkoutUrl);
  };

  const handlePlaceOrder = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedBatch || submittingRef.current) return;

    const trimmedPhone = phone.trim();
    const trimmedDistrict = district.trim();
    const trimmedAddress = address.trim();
    const quantity = Number(quantityKg);

    if (!trimmedPhone || !trimmedDistrict || !trimmedAddress) {
      setFormError(
        "Phone number, delivery district, and delivery address are required.",
      );
      return;
    }

    if (
      !Number.isInteger(quantity) ||
      quantity < selectedBatch.minOrderKg ||
      quantity > selectedBatch.availableKg
    ) {
      setFormError(
        `Enter a whole number between ${selectedBatch.minOrderKg} kg and ${selectedBatch.availableKg} kg.`,
      );
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setFormError(null);

    try {
      // ponytail: /api/orders reads delivery details from the DB user profile, so
      // checkout updates the profile (one address per buyer); add per-order delivery
      // fields if buyers need different addresses per order.
      const profileUpdate = await authClient.updateUser({
        phone: trimmedPhone,
        district: trimmedDistrict,
        address: trimmedAddress,
      });

      if (profileUpdate.error) {
        throw new Error(
          profileUpdate.error.message ||
            "Could not save your delivery details. Please try again.",
        );
      }

      const response = await apiClient.post<Order>(
        "/api/orders",
        { batchId: selectedBatch._id, quantityKg: quantity },
        { authenticated: true },
      );

      if (!response.data) {
        throw new Error("Order could not be created.");
      }

      await startStripeCheckout(response.data._id);
    } catch (error) {
      setFormError(getErrorMessage(error));
      void batchesQuery.refetch();
      void ordersQuery.refetch();
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handlePayExistingOrder = async (orderId: string) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setPayError(null);
    try {
      await startStripeCheckout(orderId);
    } catch (error) {
      setPayError(getErrorMessage(error));
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (isAuthPending || !user || user.role !== "user") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <span className="text-sm text-text-muted" role="status">
          Loading marketplace...
        </span>
      </div>
    );
  }

  const orderQuantity = Number(quantityKg);
  const estimatedTotal =
    selectedBatch &&
    Number.isInteger(orderQuantity) &&
    orderQuantity >= selectedBatch.minOrderKg &&
    orderQuantity <= selectedBatch.availableKg
      ? orderQuantity * selectedBatch.pricePerKg + selectedBatch.deliveryCharge
      : null;

  return (
    <div className="min-h-screen bg-background text-text-main">
      <header className="border-b border-border-subtle bg-surface">
        <Container className="flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <Sprout className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-base font-semibold">Buyer Portal</h1>
              <p className="text-xs text-text-muted">KrishiHaat Marketplace</p>
            </div>
          </div>
          <nav aria-label="Buyer sections" className="hidden items-center gap-1 md:flex">
            <a
              href="#harvests"
              className="rounded-lg px-3 py-2 text-sm font-medium text-text-muted hover:bg-surface-hover hover:text-text-main"
            >
              Browse Harvests
            </a>
            <a
              href="#orders"
              className="rounded-lg px-3 py-2 text-sm font-medium text-text-muted hover:bg-surface-hover hover:text-text-main"
            >
              My Orders
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-sm font-medium text-text-main">{user.name}</span>
              <span className="text-xs text-text-muted">{user.email}</span>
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

      <main className="py-8">
        <Container className="space-y-10">
          <section
            id="harvests"
            className="scroll-mt-24 rounded-2xl border border-border-subtle bg-surface p-6 sm:p-8"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <Badge variant="accent" className="mb-2">
                  Live Harvests
                </Badge>
                <h2 className="text-2xl font-bold tracking-tight text-text-main">
                  Browse Available Harvests
                </h2>
                <p className="mt-1 text-sm text-text-muted">
                  Pre-order directly from verified farm operators. Payment is handled securely by Stripe.
                </p>
              </div>
              <div className="flex gap-2 md:hidden">
                <a
                  href="#orders"
                  className="rounded-lg border border-border-subtle px-3 py-2 text-sm font-medium text-text-main"
                >
                  My Orders
                </a>
                <a
                  href="#harvests"
                  className="rounded-lg border border-border-subtle px-3 py-2 text-sm font-medium text-text-main"
                >
                  Browse Harvests
                </a>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <label className="flex-1 text-xs font-medium text-text-muted">
                Category
                <select
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-border-subtle bg-background px-3 py-2 text-sm text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
                >
                  <option value="all">All categories</option>
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex-1 text-xs font-medium text-text-muted">
                District
                <select
                  value={districtFilter}
                  onChange={(event) => setDistrictFilter(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-border-subtle bg-background px-3 py-2 text-sm text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
                >
                  <option value="all">All districts</option>
                  {districts.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {batchesLoading && (
              <p className="mt-8 text-center text-sm text-text-muted" role="status">
                Loading harvest batches...
              </p>
            )}

            {!batchesLoading && batchesError && (
              <div className="mt-8 flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center text-sm text-destructive">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
                <p>{batchesError}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void batchesQuery.refetch()}
                >
                  Retry
                </Button>
              </div>
            )}

            {!batchesLoading && !batchesError && visibleBatches.length === 0 && (
              <p className="mt-8 rounded-xl border border-border-subtle bg-background p-8 text-center text-sm text-text-muted">
                {batches.length === 0
                  ? "No open harvest batches are available right now."
                  : "No harvests match the selected filters."}
              </p>
            )}

            {!batchesLoading && !batchesError && visibleBatches.length > 0 && (
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {visibleBatches.map((batch) => {
                  const orderable = isBatchOrderable(batch);
                  return (
                    <article
                      key={batch._id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-xs"
                    >
                      <div className="relative aspect-[4/3] bg-surface-hover">
                        <Image
                          src={batch.imageUrl}
                          alt={batch.title}
                          fill
                          unoptimized
                          sizes="(min-width: 1024px) 340px, (min-width: 640px) 50vw, 100vw"
                          className="object-cover"
                        />
                        <Badge
                          variant={orderable ? "accent" : "neutral"}
                          className="absolute left-3 top-3 bg-surface shadow-xs"
                        >
                          {orderable ? "Open" : "Unavailable"}
                        </Badge>
                      </div>
                      <div className="flex flex-1 flex-col p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                              {batch.cropName} · {batch.category}
                            </p>
                            <h3 className="mt-1 text-lg font-semibold leading-snug text-text-main">
                              {batch.title}
                            </h3>
                          </div>
                          <p className="shrink-0 text-right text-base font-semibold text-primary">
                            {formatCurrency(batch.pricePerKg)}
                            <span className="block text-xs font-normal text-text-muted">
                              per kg
                            </span>
                          </p>
                        </div>
                        <p className="mt-3 line-clamp-2 text-sm text-text-muted">
                          {batch.description}
                        </p>
                        <dl className="mt-4 space-y-2 border-t border-border-subtle pt-4 text-sm text-text-muted">
                          <div className="flex items-center gap-2">
                            <MapPin className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                            <dt className="sr-only">District</dt>
                            <dd>
                              {batch.district} · {batch.farmName}
                            </dd>
                          </div>
                          <div className="flex items-center gap-2">
                            <CalendarDays className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                            <dt className="sr-only">Harvest date</dt>
                            <dd>Harvest: {formatDate(batch.harvestDate)}</dd>
                          </div>
                          <div className="flex items-center gap-2">
                            <Store className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                            <dt className="sr-only">Operator</dt>
                            <dd>Operator: {batch.operatorName}</dd>
                          </div>
                        </dl>
                        <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-4 text-sm">
                          <span>
                            Available:{" "}
                            <strong className="text-text-main">
                              {formatWeight(batch.availableKg)}
                            </strong>
                            <span className="block text-xs text-text-muted">
                              Min {batch.minOrderKg} kg · Delivery {formatCurrency(batch.deliveryCharge)}
                            </span>
                          </span>
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={!orderable}
                            onClick={() => openCheckout(batch)}
                          >
                            {orderable ? "Pre-order" : "Unavailable"}
                          </Button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section
            id="orders"
            className="scroll-mt-24 rounded-2xl border border-border-subtle bg-surface p-6 sm:p-8"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-text-main">
                  My Orders
                </h2>
                <p className="mt-1 text-sm text-text-muted">
                  Order and payment status shown here is confirmed by the server, including Stripe webhook updates.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                isLoading={ordersLoading || ordersQuery.isFetching}
                onClick={() => void ordersQuery.refetch()}
                leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
              >
                Refresh Orders
              </Button>
            </div>

            {(ordersError || payError) && (
              <div className="mt-6 flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center text-sm text-destructive">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
                <p>{ordersError ?? payError}</p>
                {ordersError ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void ordersQuery.refetch()}
                  >
                    Retry
                  </Button>
                ) : (
                  <Button variant="ghost" size="sm" onClick={() => setPayError(null)}>
                    Dismiss
                  </Button>
                )}
              </div>
            )}

            {!ordersLoading && !ordersError && orders.length === 0 && (
              <p className="mt-6 rounded-xl border border-border-subtle bg-background p-8 text-center text-sm text-text-muted">
                You have no orders yet. Choose a harvest above to place your first pre-order.
              </p>
            )}

            {!ordersLoading && !ordersError && orders.length > 0 && (
              <div className="mt-6 space-y-4">
                {orders.map((order) => (
                  <article
                    key={order._id}
                    className="rounded-xl border border-border-subtle bg-background p-5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-xs font-medium text-text-muted">
                          {order.cropName}
                          {order.createdAt ? ` · ${formatDate(order.createdAt)}` : ""}
                        </p>
                        <h3 className="mt-1 text-base font-semibold text-text-main">
                          {order.batchTitle}
                        </h3>
                        <p className="mt-1 text-sm text-text-muted">
                          {formatWeight(order.quantityKg)} × {formatCurrency(order.pricePerKg)} ·
                          Delivery {formatCurrency(order.deliveryCharge)}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={ORDER_STATUS_STYLES[order.status] ?? "neutral"}>
                          Order: {order.status}
                        </Badge>
                        <Badge
                          variant={PAYMENT_STATUS_STYLES[order.paymentStatus] ?? "neutral"}
                        >
                          Payment: {order.paymentStatus}
                        </Badge>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-col gap-3 border-t border-border-subtle pt-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="text-sm text-text-muted">
                        <p>
                          Deliver to:{" "}
                          <span className="font-medium text-text-main">
                            {order.deliveryAddress}, {order.deliveryDistrict}
                          </span>
                        </p>
                        <p>Phone: {order.buyerPhone}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-base font-semibold text-primary">
                          Total {formatCurrency(order.totalAmount)}
                        </span>
                        {order.status === "pending" && order.paymentStatus === "unpaid" && (
                          <Button
                            variant="primary"
                            size="sm"
                            isLoading={isSubmitting}
                            disabled={isSubmitting}
                            onClick={() => void handlePayExistingOrder(order._id)}
                          >
                            Complete Payment
                          </Button>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </Container>
      </main>

      {selectedBatch && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-title"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border-subtle bg-surface p-6 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="checkout-title" className="text-xl font-bold text-text-main">
                  Pre-order {selectedBatch.cropName}
                </h2>
                <p className="mt-1 text-sm text-text-muted">{selectedBatch.title}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedBatch(null)}
                aria-label="Close checkout"
              >
                Close
              </Button>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-background p-4 text-sm">
              <div>
                <dt className="text-xs text-text-muted">Price per kg</dt>
                <dd className="font-medium text-text-main">
                  {formatCurrency(selectedBatch.pricePerKg)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Available</dt>
                <dd className="font-medium text-text-main">
                  {formatWeight(selectedBatch.availableKg)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Minimum order</dt>
                <dd className="font-medium text-text-main">
                  {selectedBatch.minOrderKg} kg
                </dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Delivery charge</dt>
                <dd className="font-medium text-text-main">
                  {formatCurrency(selectedBatch.deliveryCharge)}
                </dd>
              </div>
            </dl>

            {formError && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handlePlaceOrder} className="mt-5 space-y-4">
              <label className="block text-sm font-medium text-text-main">
                Quantity (kg) <span className="text-destructive">*</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={selectedBatch.minOrderKg}
                  max={selectedBatch.availableKg}
                  step={1}
                  required
                  value={quantityKg}
                  onChange={(event) => setQuantityKg(event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-border-subtle bg-background px-3.5 py-2.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
                />
              </label>
              <label className="block text-sm font-medium text-text-main">
                Buyer Phone <span className="text-destructive">*</span>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="01700000000"
                  className="mt-1.5 w-full rounded-lg border border-border-subtle bg-background px-3.5 py-2.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
                />
              </label>
              <label className="block text-sm font-medium text-text-main">
                Delivery District <span className="text-destructive">*</span>
                <input
                  type="text"
                  required
                  value={district}
                  onChange={(event) => setDistrict(event.target.value)}
                  placeholder="e.g. Dhaka"
                  className="mt-1.5 w-full rounded-lg border border-border-subtle bg-background px-3.5 py-2.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
                />
              </label>
              <label className="block text-sm font-medium text-text-main">
                Delivery Address <span className="text-destructive">*</span>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder="Street address or area"
                  className="mt-1.5 w-full rounded-lg border border-border-subtle bg-background px-3.5 py-2.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
                />
              </label>

              <div className="flex items-center justify-between border-t border-border-subtle pt-4">
                <span className="text-sm text-text-muted">
                  Total (incl. delivery)
                </span>
                <span className="text-lg font-semibold text-primary">
                  {estimatedTotal !== null ? formatCurrency(estimatedTotal) : "—"}
                </span>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={isSubmitting}
                className="w-full"
              >
                Continue to Stripe Checkout
              </Button>
              <p className="text-center text-xs text-text-muted">
                Your delivery details are saved to your profile before the order is placed.
              </p>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
