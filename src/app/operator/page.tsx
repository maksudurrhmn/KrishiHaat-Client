"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { formatCurrency, formatDate, formatWeight } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { Badge, Button, Container } from "@/components/ui";
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Sprout,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type {
  ApiErrorResponse,
  Batch,
  Crop,
  Order,
  OrderPaymentStatus,
  OrderStatus,
} from "@/types";
import Link from "next/link";

type Tab = "overview" | "batches" | "orders";

interface BatchFormState {
  cropId: string;
  title: string;
  description: string;
  imageUrl: string;
  district: string;
  harvestDate: string;
  totalKg: string;
  pricePerKg: string;
  minOrderKg: string;
  deliveryCharge: string;
}

const EMPTY_FORM: BatchFormState = {
  cropId: "",
  title: "",
  description: "",
  imageUrl: "",
  district: "",
  harvestDate: "",
  totalKg: "",
  pricePerKg: "",
  minOrderKg: "1",
  deliveryCharge: "0",
};

const INPUT_CLASS =
  "mt-1.5 w-full rounded-lg border border-border-subtle bg-background px-3.5 py-2.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary";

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

const getErrorMessage = (error: unknown): string => {
  if (error instanceof ApiClientError) {
    const data = error.data as ApiErrorResponse | undefined;
    const fieldErrors = data?.errors
      ? Object.values(data.errors).flat().filter(Boolean)
      : [];

    return fieldErrors.length > 0 ? fieldErrors.join(" ") : error.message;
  }

  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
};

const toBatchForm = (
  batch: Batch | null,
  defaultCropId: string,
): BatchFormState =>
  batch
    ? {
        cropId: typeof batch.cropId === "string" ? batch.cropId : defaultCropId,
        title: batch.title,
        description: batch.description,
        imageUrl: batch.imageUrl,
        district: batch.district,
        harvestDate: batch.harvestDate.slice(0, 10),
        totalKg: String(batch.totalKg),
        pricePerKg: String(batch.pricePerKg),
        minOrderKg: String(batch.minOrderKg),
        deliveryCharge: String(batch.deliveryCharge),
      }
    : { ...EMPTY_FORM, cropId: defaultCropId };

export default function OperatorDashboardPage() {
  const { user, isAuthPending, isAuthenticated, signOut } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  const isOperator = isAuthenticated && user?.role === "operator";
  // ponytail: legacy verified operators predate applicationStatus, so
  // isVerified remains the positive signal unless status is explicitly rejected.
  const isRejectedOperator = user?.applicationStatus === "rejected";
  const isVerifiedOperator = user?.isVerified === true && !isRejectedOperator;
  const canMutate = isOperator && isVerifiedOperator;

  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [isSigningOut, setIsSigningOut] = useState(false);

  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [form, setForm] = useState<BatchFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmittingBatch, setIsSubmittingBatch] = useState(false);
  const [deletingBatchId, setDeletingBatchId] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const cropsQuery = useQuery({
    queryKey: ["crops"],
    queryFn: async () => {
      const response = await apiClient.get<Crop[]>("/api/crops");
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: isOperator,
  });

  const batchesQuery = useQuery({
    queryKey: ["operator", "batches"],
    queryFn: async () => {
      const response = await apiClient.get<Batch[]>(
        "/api/batches/operator/my",
        { authenticated: true },
      );
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: isOperator,
  });

  const ordersQuery = useQuery({
    queryKey: ["operator", "orders"],
    queryFn: async () => {
      const response = await apiClient.get<Order[]>("/api/orders/operator/my", {
        authenticated: true,
      });
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: isOperator,
  });

  const crops = useMemo(() => cropsQuery.data ?? [], [cropsQuery.data]);
  const batches = useMemo(() => batchesQuery.data ?? [], [batchesQuery.data]);
  const orders = useMemo(() => ordersQuery.data ?? [], [ordersQuery.data]);

  useEffect(() => {
    if (!isAuthPending && (!isAuthenticated || !user)) {
      router.replace("/login?callbackURL=/operator");
    } else if (!isAuthPending && user && user.role !== "operator") {
      router.replace(user.role === "user" ? "/buyer" : "/login");
    }
  }, [isAuthenticated, isAuthPending, router, user]);

  const handleSignOut = async () => {
    try {
      setIsSigningOut(true);
      await signOut();
      router.replace("/login");
    } catch {
      setIsSigningOut(false);
    }
  };

  const openCreateForm = () => {
    setEditingBatch(null);
    setForm(toBatchForm(null, crops[0]?._id ?? ""));
    setFormError(null);
    setSuccessMessage(null);
    setIsFormOpen(true);
  };

  const openEditForm = (batch: Batch) => {
    setEditingBatch(batch);
    setForm(toBatchForm(batch, ""));
    setFormError(null);
    setSuccessMessage(null);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingBatch(null);
    setFormError(null);
  };

  // ponytail: uses loaded orders to hide ineligible deletes; backend delete
  // checks confirmed orders authoritatively, so stale data yields a 409.
  const canDeleteBatch = (batch: Batch): boolean =>
    canMutate &&
    batch.status === "open" &&
    !orders.some(
      (order) =>
        typeof order.batchId === "string" &&
        order.batchId === batch._id &&
        order.status === "confirmed",
    );

  const handleBatchSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canMutate || submittingRef.current) return;

    const title = form.title.trim();
    const description = form.description.trim();
    const imageUrl = form.imageUrl.trim();
    const district = form.district.trim();
    const totalKg = Number(form.totalKg);
    const pricePerKg = Number(form.pricePerKg);
    const minOrderKg = Number(form.minOrderKg);
    const deliveryCharge = Number(form.deliveryCharge);
    const harvestIso = form.harvestDate
      ? `${form.harvestDate}T00:00:00.000Z`
      : "";

    if (
      !form.cropId ||
      title.length < 5 ||
      description.length < 20 ||
      !imageUrl ||
      district.length < 2 ||
      !form.harvestDate ||
      Number.isNaN(new Date(harvestIso).getTime()) ||
      new Date(harvestIso).getTime() <= Date.now() ||
      !Number.isInteger(totalKg) ||
      totalKg < 1 ||
      !(pricePerKg > 0) ||
      !Number.isInteger(minOrderKg) ||
      minOrderKg < 1 ||
      minOrderKg > totalKg ||
      !(deliveryCharge >= 0)
    ) {
      setFormError(
        "Complete all fields: future harvest date, whole-number quantities, minimum order ≤ total quantity, positive price per kg, and non-negative delivery charge.",
      );
      return;
    }

    const payload = {
      cropId: form.cropId,
      title,
      description,
      imageUrl,
      district,
      harvestDate: harvestIso,
      totalKg,
      pricePerKg,
      minOrderKg,
      deliveryCharge,
    };

    submittingRef.current = true;
    setIsSubmittingBatch(true);
    setFormError(null);
    setActionError(null);
    setSuccessMessage(null);

    try {
      if (editingBatch) {
        // Only send changed fields: the backend requires harvestDate to be in
        // the future whenever it is included, even on an existing batch.
        const changes = Object.fromEntries(
          Object.entries(payload).filter(
            ([key, value]) =>
              String(value) !== String(editingBatch[key as keyof Batch] ?? ""),
          ),
        );

        if (Object.keys(changes).length === 0) {
          setFormError("No changes to save.");
          return;
        }

        await apiClient.patch<Batch>(
          `/api/batches/${editingBatch._id}`,
          changes,
          { authenticated: true },
        );
        setSuccessMessage("Harvest batch updated.");
      } else {
        await apiClient.post<Batch>("/api/batches", payload, {
          authenticated: true,
        });
        setSuccessMessage("Harvest batch published.");
      }

      await queryClient.invalidateQueries({
        queryKey: ["operator", "batches"],
      });
      closeForm();
    } catch (error) {
      setFormError(getErrorMessage(error));
      void batchesQuery.refetch();
    } finally {
      submittingRef.current = false;
      setIsSubmittingBatch(false);
    }
  };

  const handleDeleteBatch = async (batch: Batch) => {
    if (!canDeleteBatch(batch) || submittingRef.current) return;

    const confirmed = window.confirm(
      `Delete "${batch.title}"? This cannot be undone.`,
    );
    if (!confirmed) return;

    submittingRef.current = true;
    setDeletingBatchId(batch._id);
    setActionError(null);
    setSuccessMessage(null);

    try {
      await apiClient.delete(`/api/batches/${batch._id}`, {
        authenticated: true,
      });
      await queryClient.invalidateQueries({
        queryKey: ["operator", "batches"],
      });
      setSuccessMessage("Harvest batch deleted.");
    } catch (error) {
      setActionError(getErrorMessage(error));
      void batchesQuery.refetch();
    } finally {
      submittingRef.current = false;
      setDeletingBatchId(null);
    }
  };

  const handleOrderStatus = async (
    order: Order,
    status: "dispatched" | "delivered",
  ) => {
    if (!canMutate || submittingRef.current) return;

    submittingRef.current = true;
    setUpdatingOrderId(order._id);
    setActionError(null);
    setSuccessMessage(null);

    try {
      await apiClient.patch<Order>(
        `/api/orders/${order._id}/status`,
        { status },
        { authenticated: true },
      );
      await queryClient.invalidateQueries({ queryKey: ["operator", "orders"] });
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
      setUpdatingOrderId(null);
    }
  };

  if (isAuthPending || !user || user.role !== "operator") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <span
          className="flex h-8 w-8 items-center justify-center"
          role="status"
          aria-label="Loading operator dashboard"
        >
          <span className="h-8 w-8 animate-spin rounded-full border-2 border-border-subtle border-t-primary" />
        </span>
      </div>
    );
  }

  const openBatches = batches.filter((batch) => batch.status === "open");
  const paidOrders = orders.filter((order) => order.paymentStatus === "paid");
  const pendingOrders = paidOrders.filter(
    (order) => order.status === "confirmed" || order.status === "dispatched",
  );

  return (
    <div className="min-h-screen bg-background text-text-main">
      <header className="border-b border-border-subtle bg-surface">
        <Container className="flex h-16 items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs font-bold text-sm">
                <Sprout className="h-5 w-5" aria-hidden="true" />
              </span>
            </Link>
            <div>
              <h1 className="text-base font-semibold">Operator Portal</h1>
              <p className="text-xs text-text-muted">
                {user.farmName || "Farm Management"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-sm font-medium text-text-main">
                {user.name}
              </span>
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
        <Container className="space-y-6">
          <div className="rounded-2xl border border-border-subtle bg-surface p-6 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <Badge variant="outline">Farm Operator</Badge>
                  <Badge
                    variant={isVerifiedOperator ? "accent" : "destructive"}
                  >
                    {isVerifiedOperator
                      ? "Verified Operator"
                      : isRejectedOperator
                        ? "Application Rejected"
                        : "Pending Verification"}
                  </Badge>
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-text-main">
                  {user.farmName || "Farm Dashboard"}
                </h2>
                <p className="mt-1 text-sm text-text-muted">
                  Manage your harvest batches and fulfill incoming pre-orders.
                </p>
              </div>
              <Button
                variant="outline"
                size="md"
                onClick={() => router.push("/")}
                className="self-start"
              >
                View Marketplace
              </Button>
            </div>
          </div>

          {isRejectedOperator && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
            >
              <Ban className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <p>
                <span className="font-semibold">
                  Operator Application Rejected:
                </span>{" "}
                An administrator rejected your application, so verified operator
                features are unavailable. You cannot create, edit, or delete
                batches or update order statuses. Your existing batches and
                orders remain visible. Contact an administrator if you believe
                this was a mistake.
              </p>
            </div>
          )}

          {!isRejectedOperator && !isVerifiedOperator && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <Clock
                className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
                aria-hidden="true"
              />
              <p>
                <span className="font-semibold">
                  Account Pending Verification:
                </span>{" "}
                An administrator must verify your farm before you can publish or
                edit batches and update order statuses. Your existing batches
                and orders remain visible.
              </p>
            </div>
          )}

          {(actionError || successMessage) && (
            <div
              role={actionError ? "alert" : "status"}
              className={`flex items-start gap-2 rounded-xl border p-4 text-sm ${
                actionError
                  ? "border-destructive/30 bg-destructive/10 text-destructive"
                  : "border-accent/30 bg-accent-light text-accent"
              }`}
            >
              {actionError ? (
                <AlertCircle
                  className="h-4 w-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              ) : (
                <CheckCircle2
                  className="h-4 w-4 shrink-0 mt-0.5"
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

          <nav
            aria-label="Operator dashboard sections"
            className="flex flex-wrap gap-2 border-b border-border-subtle pb-3"
          >
            {(
              [
                ["overview", "Overview"],
                ["batches", "My Batches"],
                ["orders", "Orders"],
              ] as const
            ).map(([tab, label]) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={activeTab === tab}
                aria-controls={`panel-${tab}`}
                onClick={() => setActiveTab(tab)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                  activeTab === tab
                    ? "bg-primary text-primary-foreground"
                    : "text-text-muted hover:bg-surface-hover hover:text-text-main"
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {activeTab === "overview" && (
            <section
              id="panel-overview"
              role="tabpanel"
              aria-label="Overview"
              className="space-y-6"
            >
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ["Harvest Batches", batches.length],
                  ["Open Batches", openBatches.length],
                  ["Paid Orders", paidOrders.length],
                  ["To Fulfill", pendingOrders.length],
                ].map(([label, value]) => (
                  <div
                    key={String(label)}
                    className="rounded-xl border border-border-subtle bg-surface p-5"
                  >
                    <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
                      {label}
                    </p>
                    <p className="mt-2 text-3xl font-bold text-primary">
                      {value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-border-subtle bg-surface p-6">
                <h3 className="text-base font-semibold">Farm Profile</h3>
                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-xs text-text-muted">Farm Name</dt>
                    <dd className="font-medium">
                      {user.farmName || "Not specified"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-text-muted">District</dt>
                    <dd className="font-medium">
                      {user.district || "Not specified"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-text-muted">Phone</dt>
                    <dd className="font-medium">
                      {user.phone || "Not provided"}
                    </dd>
                  </div>
                </dl>
              </div>
            </section>
          )}

          {activeTab === "batches" && (
            <section
              id="panel-batches"
              role="tabpanel"
              aria-label="My Batches"
              className="space-y-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-bold">My Batches</h2>
                  <p className="text-sm text-text-muted">
                    Create and manage your harvest pre-order batches.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    isLoading={batchesQuery.isFetching}
                    onClick={() => void batchesQuery.refetch()}
                    leftIcon={
                      <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    }
                  >
                    Refresh
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={!canMutate}
                    onClick={openCreateForm}
                    leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
                  >
                    New Batch
                  </Button>
                </div>
              </div>

              {batchesQuery.isLoading ? (
                <p className="py-10 text-center text-sm text-text-muted">
                  Loading batches...
                </p>
              ) : batchesQuery.error ? (
                <div className="flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-sm text-destructive">
                  <AlertCircle className="h-5 w-5" aria-hidden="true" />
                  <p>{getErrorMessage(batchesQuery.error)}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void batchesQuery.refetch()}
                  >
                    Retry
                  </Button>
                </div>
              ) : batches.length === 0 ? (
                <div className="rounded-xl border border-border-subtle bg-surface py-12 text-center text-sm text-text-muted">
                  No harvest batches yet.{" "}
                  {canMutate ? "Create your first batch to get started." : ""}
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {batches.map((batch) => (
                    <article
                      key={batch._id}
                      className="flex flex-col rounded-xl border border-border-subtle bg-surface p-5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                            {batch.cropName} · {batch.district}
                          </p>
                          <h3 className="mt-1 text-base font-semibold">
                            {batch.title}
                          </h3>
                        </div>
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

                      <dl className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-background p-3 text-xs">
                        <div>
                          <dt className="text-text-muted">Price / kg</dt>
                          <dd className="font-semibold text-text-main">
                            {formatCurrency(batch.pricePerKg)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-text-muted">Available / Total</dt>
                          <dd className="font-semibold text-text-main">
                            {formatWeight(batch.availableKg)} /{" "}
                            {formatWeight(batch.totalKg)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-text-muted">Min order</dt>
                          <dd className="font-semibold text-text-main">
                            {batch.minOrderKg} kg
                          </dd>
                        </div>
                        <div>
                          <dt className="text-text-muted">
                            Delivery charge / kg
                          </dt>
                          <dd className="font-semibold text-text-main">
                            {formatCurrency(batch.deliveryCharge)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-text-muted">Harvest date</dt>
                          <dd className="font-semibold text-text-main">
                            {formatDate(batch.harvestDate)}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-4 flex flex-wrap gap-2">
                        {canMutate && batch.status === "open" && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditForm(batch)}
                            leftIcon={
                              <Pencil
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            }
                          >
                            Edit
                          </Button>
                        )}
                        {canDeleteBatch(batch) && (
                          <Button
                            variant="destructive"
                            size="sm"
                            isLoading={deletingBatchId === batch._id}
                            onClick={() => void handleDeleteBatch(batch)}
                            leftIcon={
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            }
                          >
                            Delete
                          </Button>
                        )}
                        {(!canMutate || batch.status !== "open") && (
                          <p className="self-center text-xs text-text-muted">
                            {canMutate
                              ? "Only open batches can be edited."
                              : "Verification required."}
                          </p>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === "orders" && (
            <section
              id="panel-orders"
              role="tabpanel"
              aria-label="Orders"
              className="space-y-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-bold">Orders</h2>
                  <p className="text-sm text-text-muted">
                    Pre-orders for your harvest batches, confirmed by Stripe
                    payment.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  isLoading={ordersQuery.isFetching}
                  onClick={() => void ordersQuery.refetch()}
                  leftIcon={
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  }
                >
                  Refresh Orders
                </Button>
              </div>

              {ordersQuery.isLoading ? (
                <p className="py-10 text-center text-sm text-text-muted">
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
              ) : orders.length === 0 ? (
                <div className="rounded-xl border border-border-subtle bg-surface py-12 text-center text-sm text-text-muted">
                  No orders received yet.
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

                    return (
                      <article
                        key={order._id}
                        className="rounded-xl border border-border-subtle bg-surface p-5"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                              {order.cropName} · {order.batchTitle}
                            </p>
                            <p className="mt-1 text-sm font-medium text-text-main">
                              Ref: {order.tranId}
                            </p>
                            {order.createdAt && (
                              <p className="text-xs text-text-muted">
                                Placed {formatDate(order.createdAt)}
                              </p>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge
                              variant={
                                PAYMENT_STATUS_STYLES[order.paymentStatus]
                              }
                            >
                              {order.paymentStatus.replace("_", " ")}
                            </Badge>
                            <Badge variant={ORDER_STATUS_STYLES[order.status]}>
                              {order.status}
                            </Badge>
                          </div>
                        </div>

                        <dl className="mt-4 grid gap-3 rounded-lg bg-background p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                          <div>
                            <dt className="text-xs text-text-muted">Buyer</dt>
                            <dd className="font-medium">{order.buyerName}</dd>
                            <dd className="text-xs text-text-muted">
                              {order.buyerPhone}
                            </dd>
                            <dd className="text-xs text-text-muted">
                              {order.buyerEmail}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs text-text-muted">
                              Delivery
                            </dt>
                            <dd className="font-medium">
                              {order.deliveryDistrict}
                            </dd>
                            <dd className="text-xs text-text-muted">
                              {order.deliveryAddress}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs text-text-muted">
                              Quantity
                            </dt>
                            <dd className="font-medium">
                              {formatWeight(order.quantityKg)}
                            </dd>
                            <dd className="text-xs text-text-muted">
                              {formatCurrency(order.pricePerKg)} / kg
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs text-text-muted">
                              Total (incl. delivery)
                            </dt>
                            <dd className="text-base font-semibold text-primary">
                              {formatCurrency(order.totalAmount)}
                            </dd>
                            <dd className="text-xs text-text-muted">
                              Delivery {formatCurrency(order.deliveryCharge)}
                            </dd>
                          </div>
                        </dl>

                        {(canDispatch || canDeliver) && (
                          <div className="mt-4 flex justify-end">
                            <Button
                              variant="primary"
                              size="sm"
                              isLoading={updatingOrderId === order._id}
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
                              {canDispatch ? "Dispatch" : "Mark Delivered"}
                            </Button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </Container>
      </main>

      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="batch-form-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border-subtle bg-surface p-6 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="batch-form-title"
                  className="text-xl font-bold text-text-main"
                >
                  {editingBatch ? "Edit Harvest Batch" : "New Harvest Batch"}
                </h2>
                <p className="mt-1 text-sm text-text-muted">
                  Fields marked with * are required by the backend.
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={closeForm}
                aria-label="Close batch form"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>

            {cropsQuery.error && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{getErrorMessage(cropsQuery.error)}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void cropsQuery.refetch()}
                >
                  Retry
                </Button>
              </div>
            )}

            {formError && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle
                  className="h-4 w-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleBatchSubmit} className="mt-5 space-y-4">
              <label className="block text-sm font-medium text-text-main">
                Crop <span className="text-destructive">*</span>
                <select
                  required
                  disabled={Boolean(editingBatch) || cropsQuery.isLoading}
                  value={form.cropId}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      cropId: event.target.value,
                    }))
                  }
                  className={INPUT_CLASS}
                >
                  <option value="">Select an active crop</option>
                  {crops.map((crop) => (
                    <option key={crop._id} value={crop._id}>
                      {crop.name} ({crop.category})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm font-medium text-text-main">
                Title <span className="text-destructive">*</span>
                <input
                  type="text"
                  required
                  minLength={5}
                  maxLength={150}
                  value={form.title}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                  placeholder="Fresh harvest from our farm"
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block text-sm font-medium text-text-main">
                Description <span className="text-destructive">*</span>
                <textarea
                  required
                  minLength={20}
                  maxLength={1500}
                  rows={3}
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  placeholder="Describe the harvest, quality, and packaging"
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block text-sm font-medium text-text-main">
                Image URL <span className="text-destructive">*</span>
                <input
                  type="url"
                  required
                  value={form.imageUrl}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      imageUrl: event.target.value,
                    }))
                  }
                  placeholder="https://example.com/harvest.jpg"
                  className={INPUT_CLASS}
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-text-main">
                  District <span className="text-destructive">*</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={form.district}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        district: event.target.value,
                      }))
                    }
                    placeholder="e.g. Dhaka"
                    className={INPUT_CLASS}
                  />
                </label>

                <label className="block text-sm font-medium text-text-main">
                  Harvest Date <span className="text-destructive">*</span>
                  <input
                    type="date"
                    required
                    value={form.harvestDate}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        harvestDate: event.target.value,
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </label>

                <label className="block text-sm font-medium text-text-main">
                  Total Quantity (kg){" "}
                  <span className="text-destructive">*</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1}
                    required
                    value={form.totalKg}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        totalKg: event.target.value,
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </label>

                <label className="block text-sm font-medium text-text-main">
                  Price per kg (BDT) <span className="text-destructive">*</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={1}
                    step="0.01"
                    required
                    value={form.pricePerKg}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        pricePerKg: event.target.value,
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </label>

                <label className="block text-sm font-medium text-text-main">
                  Minimum Order (kg) <span className="text-destructive">*</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1}
                    required
                    value={form.minOrderKg}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        minOrderKg: event.target.value,
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </label>

                <label className="block text-sm font-medium text-text-main">
                  Delivery Charge / kg (BDT){" "}
                  <span className="text-destructive">*</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="0.01"
                    required
                    value={form.deliveryCharge}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        deliveryCharge: event.target.value,
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border-subtle pt-4">
                <Button variant="outline" size="md" onClick={closeForm}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={!canMutate || cropsQuery.isLoading}
                  isLoading={isSubmittingBatch}
                  leftIcon={<Sprout className="h-4 w-4" aria-hidden="true" />}
                >
                  {editingBatch ? "Save Changes" : "Publish Batch"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
