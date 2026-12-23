"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { CROP_CATEGORIES } from "@/lib/constants";
import { formatCurrency, formatDate, formatWeight } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { Badge, Button, Container } from "@/components/ui";
import {
  AlertCircle,
  CheckCircle2,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sprout,
  Trash2,
  X,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import type {
  ApiErrorResponse,
  Batch,
  BatchStatus,
  Crop,
  CropCategory,
  OrderPaymentStatus,
  OrderStatus,
  PendingOperator,
  AdminAnalytics,
} from "@/types";
import Link from "next/link";

type Tab = "overview" | "operators" | "crops" | "batches";
type OperatorTab = "pending" | "rejected";

function OperatorListFeedback({
  isLoading,
  error,
  isEmpty,
  emptyMessage,
  onRetry,
}: {
  isLoading: boolean;
  error: unknown;
  isEmpty: boolean;
  emptyMessage: string;
  onRetry: () => void;
}) {
  if (isLoading) {
    return (
      <p className="py-10 text-center text-sm text-text-muted">
        Loading operators...
      </p>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-sm text-destructive">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
        <p>{getErrorMessage(error)}</p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          Retry
        </Button>
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="rounded-xl border border-border-subtle bg-surface py-12 text-center text-sm text-text-muted">
        {emptyMessage}
      </div>
    );
  }

  return null;
}

function OperatorApplicationCard({
  operator,
  actionId,
  isRejected,
  onVerify,
  onReject,
}: {
  operator: PendingOperator;
  actionId: string | null;
  isRejected: boolean;
  onVerify: () => void;
  onReject: () => void;
}) {
  return (
    <article className="rounded-xl border border-border-subtle bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">{operator.name}</h3>
          <p className="text-xs text-text-muted">{operator.email}</p>
        </div>
        <Badge variant="destructive">
          {isRejected ? "Rejected" : "Pending"}
        </Badge>
      </div>
      <dl className="mt-4 grid gap-2 rounded-lg bg-background p-3 text-xs sm:grid-cols-2">
        <div>
          <dt className="text-text-muted">Farm / Group</dt>
          <dd className="font-medium">{operator.farmName || "—"}</dd>
        </div>
        <div>
          <dt className="text-text-muted">Phone</dt>
          <dd className="font-medium">{operator.phone || "—"}</dd>
        </div>
        <div>
          <dt className="text-text-muted">District</dt>
          <dd className="font-medium">{operator.district || "—"}</dd>
        </div>
        <div>
          <dt className="text-text-muted">Registered</dt>
          <dd className="font-medium">
            {operator.createdAt ? formatDate(operator.createdAt) : "—"}
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-text-muted">Address</dt>
          <dd className="font-medium">{operator.address || "—"}</dd>
        </div>
      </dl>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          variant="primary"
          size="sm"
          isLoading={actionId === operator._id}
          onClick={onVerify}
          leftIcon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
        >
          Approve
        </Button>
        <Button
          variant="destructive"
          size="sm"
          disabled={isRejected}
          isLoading={actionId === operator._id}
          onClick={onReject}
          leftIcon={<X className="h-4 w-4" aria-hidden="true" />}
        >
          Reject
        </Button>
      </div>
    </article>
  );
}

interface CropFormState {
  name: string;
  category: CropCategory;
  imageUrl: string;
  season: string;
  description: string;
}

const EMPTY_CROP_FORM: CropFormState = {
  name: "",
  category: "Vegetable",
  imageUrl: "",
  season: "",
  description: "",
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

const formatLabel = (value: string): string =>
  value.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());

export default function AdminDashboardPage() {
  const { user, isAuthPending, isAuthenticated, signOut } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  const isAdmin = isAuthenticated && user?.role === "admin";

  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [operatorTab, setOperatorTab] = useState<OperatorTab>("pending");
  const [isSigningOut, setIsSigningOut] = useState(false);

  const [operatorActionId, setOperatorActionId] = useState<string | null>(null);
  const [cropActionId, setCropActionId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCrop, setEditingCrop] = useState<Crop | null>(null);
  const [cropForm, setCropForm] = useState<CropFormState>(EMPTY_CROP_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmittingCrop, setIsSubmittingCrop] = useState(false);
  const [batchSearch, setBatchSearch] = useState("");
  const [batchStatus, setBatchStatus] = useState<"all" | BatchStatus>("all");
  const submittingRef = useRef(false);

  const analyticsQuery = useQuery({
    queryKey: ["admin", "analytics"],
    queryFn: async () => {
      const response = await apiClient.get<AdminAnalytics>(
        "/api/analytics/admin",
        {
          authenticated: true,
        },
      );
      if (!response.data) throw new Error("Analytics data was not returned.");
      return response.data;
    },
    enabled: isAdmin,
  });

  const pendingOperatorsQuery = useQuery({
    queryKey: ["admin", "pending-operators"],
    queryFn: async () => {
      const response = await apiClient.get<PendingOperator[]>(
        "/api/users/admin/pending-operators",
        { authenticated: true },
      );
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: isAdmin,
  });

  const rejectedOperatorsQuery = useQuery({
    queryKey: ["admin", "rejected-operators"],
    queryFn: async () => {
      const response = await apiClient.get<PendingOperator[]>(
        "/api/users/admin/rejected-operators",
        { authenticated: true },
      );
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: isAdmin,
  });

  const cropsQuery = useQuery({
    queryKey: ["admin", "crops"],
    queryFn: async () => {
      const response = await apiClient.get<Crop[]>("/api/crops/admin/all", {
        authenticated: true,
      });
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: isAdmin,
  });

  const batchesQuery = useQuery({
    queryKey: ["admin", "batches"],
    queryFn: async () => {
      const response = await apiClient.get<Batch[]>("/api/batches/admin/all", {
        authenticated: true,
      });
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: isAdmin,
  });

  const pendingOperators = useMemo(
    () => pendingOperatorsQuery.data ?? [],
    [pendingOperatorsQuery.data],
  );
  const rejectedOperators = useMemo(
    () => rejectedOperatorsQuery.data ?? [],
    [rejectedOperatorsQuery.data],
  );
  const crops = useMemo(() => cropsQuery.data ?? [], [cropsQuery.data]);
  const batches = useMemo(() => batchesQuery.data ?? [], [batchesQuery.data]);

  // ponytail: search/status filter runs over the loaded batch list; add server
  // query params if admin batch monitoring grows beyond a single page.
  const visibleBatches = useMemo(() => {
    const query = batchSearch.trim().toLowerCase();

    return batches.filter((batch) => {
      if (batchStatus !== "all" && batch.status !== batchStatus) return false;
      if (!query) return true;

      return [
        batch.cropName,
        batch.title,
        batch.operatorName,
        batch.farmName,
        batch.district,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [batches, batchSearch, batchStatus]);

  useEffect(() => {
    if (isAuthPending) return;

    if (!isAuthenticated || !user) {
      router.replace("/login?callbackURL=/admin");
    } else if (user.role !== "admin") {
      router.replace(
        user.role === "operator"
          ? "/operator"
          : user.role === "user"
            ? "/buyer"
            : "/login?callbackURL=/admin",
      );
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

  const refreshAnalytics = () =>
    queryClient.invalidateQueries({ queryKey: ["admin", "analytics"] });

  const handleOperatorAction = async (
    operator: PendingOperator,
    action: "verify" | "reject",
  ) => {
    if (submittingRef.current) return;

    if (
      action === "reject" &&
      !window.confirm(`Reject the operator application from ${operator.name}?`)
    ) {
      return;
    }

    submittingRef.current = true;
    setOperatorActionId(operator._id);

    try {
      await apiClient.patch(
        `/api/users/admin/operators/${operator._id}/${action}`,
        undefined,
        { authenticated: true },
      );
      toast.success(
        action === "verify"
          ? `${operator.name} approved.`
          : `${operator.name} application rejected.`,
      );
      await Promise.all([
        pendingOperatorsQuery.refetch(),
        rejectedOperatorsQuery.refetch(),
        refreshAnalytics(),
      ]);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      submittingRef.current = false;
      setOperatorActionId(null);
    }
  };

  const openCreateCropForm = () => {
    setEditingCrop(null);
    setCropForm(EMPTY_CROP_FORM);
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditCropForm = (crop: Crop) => {
    setEditingCrop(crop);
    setCropForm({
      name: crop.name,
      category: crop.category,
      imageUrl: crop.imageUrl,
      season: crop.season,
      description: crop.description,
    });
    setFormError(null);
    setIsFormOpen(true);
  };

  const closeCropForm = () => {
    setIsFormOpen(false);
    setEditingCrop(null);
    setFormError(null);
  };

  const handleCropSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submittingRef.current) return;

    const payload = {
      name: cropForm.name.trim(),
      category: cropForm.category,
      imageUrl: cropForm.imageUrl.trim(),
      season: cropForm.season.trim(),
      description: cropForm.description.trim(),
    };

    if (
      payload.name.length < 2 ||
      payload.season.length < 2 ||
      payload.description.length < 10 ||
      !payload.imageUrl
    ) {
      setFormError(
        "Enter a name (2+ chars), season (2+ chars), image URL, and description (10+ chars).",
      );
      return;
    }

    submittingRef.current = true;
    setIsSubmittingCrop(true);
    setFormError(null);

    try {
      if (editingCrop) {
        await apiClient.patch<Crop>(`/api/crops/${editingCrop._id}`, payload, {
          authenticated: true,
        });
        toast.success("Crop updated.");
      } else {
        await apiClient.post<Crop>("/api/crops", payload, {
          authenticated: true,
        });
        toast.success("Crop created.");
      }

      await Promise.all([cropsQuery.refetch(), refreshAnalytics()]);
      closeCropForm();
    } catch (error) {
      setFormError(getErrorMessage(error));
      void cropsQuery.refetch();
    } finally {
      submittingRef.current = false;
      setIsSubmittingCrop(false);
    }
  };

  const handleToggleCropActive = async (crop: Crop) => {
    if (submittingRef.current) return;

    submittingRef.current = true;
    setCropActionId(crop._id);

    try {
      await apiClient.patch<Crop>(
        `/api/crops/${crop._id}`,
        { isActive: !crop.isActive },
        { authenticated: true },
      );
      toast.success(
        crop.isActive ? `${crop.name} deactivated.` : `${crop.name} activated.`,
      );
      await Promise.all([cropsQuery.refetch(), refreshAnalytics()]);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      submittingRef.current = false;
      setCropActionId(null);
    }
  };

  const handleDeleteCrop = async (crop: Crop) => {
    if (submittingRef.current) return;

    if (!window.confirm(`Delete crop "${crop.name}"? This cannot be undone.`)) {
      return;
    }

    submittingRef.current = true;
    setCropActionId(crop._id);

    try {
      await apiClient.delete(`/api/crops/${crop._id}`, { authenticated: true });
      toast.success(`${crop.name} deleted.`);
      await Promise.all([cropsQuery.refetch(), refreshAnalytics()]);
    } catch (error) {
      toast.error(getErrorMessage(error));
      if (error instanceof ApiClientError && error.statusCode === 409) {
        toast.error("Deactivate this crop instead of deleting it.");
      }
      void cropsQuery.refetch();
    } finally {
      submittingRef.current = false;
      setCropActionId(null);
    }
  };

  if (isAuthPending || !user || user.role !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <span
          className="h-8 w-8 animate-spin rounded-full border-2 border-border-subtle border-t-primary"
          role="status"
          aria-label="Loading admin dashboard"
        />
      </div>
    );
  }

  const analytics = analyticsQuery.data;
  const overview = analytics?.overview;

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
              <h1 className="text-base font-semibold">Admin Portal</h1>
              <p className="text-xs text-text-muted">Platform Administration</p>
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
                <div className="mb-2 flex items-center gap-2">
                  <Badge variant="primary">Administrator</Badge>
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-text-main">
                  Platform Overview
                </h2>
                <p className="mt-1 text-sm text-text-muted">
                  Monitor platform activity, review operator applications, and
                  manage crops.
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

          <nav
            role="tablist"
            aria-label="Admin dashboard sections"
            className="flex flex-wrap gap-2 border-b border-border-subtle pb-3"
          >
            {(
              [
                ["overview", "Overview"],
                ["operators", "Operators"],
                ["crops", "Crops"],
                ["batches", "Batches"],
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
              {analyticsQuery.isLoading ? (
                <p className="py-10 text-center text-sm text-text-muted">
                  Loading analytics...
                </p>
              ) : analyticsQuery.error || !analytics || !overview ? (
                <div className="flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-sm text-destructive">
                  <AlertCircle className="h-5 w-5" aria-hidden="true" />
                  <p>{getErrorMessage(analyticsQuery.error)}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void analyticsQuery.refetch()}
                  >
                    Retry
                  </Button>
                </div>
              ) : (
                <>
                  <div className="flex justify-end">
                    <Button
                      variant="outline"
                      size="sm"
                      isLoading={analyticsQuery.isFetching}
                      onClick={() => void analyticsQuery.refetch()}
                      leftIcon={
                        <RefreshCw className="h-4 w-4" aria-hidden="true" />
                      }
                    >
                      Refresh
                    </Button>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                    {[
                      ["Total Users", overview.totalUsers],
                      ["Total Buyers", overview.totalBuyers],
                      ["Total Operators", overview.totalOperators],
                      ["Verified Operators", overview.verifiedOperators],
                      ["Pending Operators", overview.pendingOperators],
                      ["Total Crops", overview.totalCrops],
                      ["Active Crops", overview.activeCrops],
                      ["Total Batches", overview.totalBatches],
                      ["Total Orders", overview.totalOrders],
                      ["Total Payments", overview.totalPayments],
                      ["Total Revenue", formatCurrency(overview.totalRevenue)],
                    ].map(([label, value]) => (
                      <div
                        key={String(label)}
                        className="rounded-xl border border-border-subtle bg-surface p-5"
                      >
                        <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
                          {label}
                        </p>
                        <p className="mt-2 text-2xl font-bold text-primary">
                          {value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="grid gap-6 lg:grid-cols-2">
                    {[
                      [
                        "Order Status Breakdown",
                        analytics.orderStatusBreakdown,
                      ],
                      [
                        "Payment Status Breakdown",
                        analytics.paymentStatusBreakdown,
                      ],
                    ].map(([title, breakdown]) => {
                      const entries = Object.entries(
                        breakdown as Record<string, number>,
                      ).sort((a, b) => b[1] - a[1]);
                      const max = Math.max(
                        1,
                        ...entries.map(([, count]) => count),
                      );

                      return (
                        <div
                          key={String(title)}
                          className="rounded-xl border border-border-subtle bg-surface p-6"
                        >
                          <h3 className="text-base font-semibold">
                            {String(title)}
                          </h3>
                          {entries.length === 0 ? (
                            <p className="mt-4 text-sm text-text-muted">
                              No data yet.
                            </p>
                          ) : (
                            <ul className="mt-4 space-y-3">
                              {entries.map(([status, count]) => (
                                <li key={status}>
                                  <div className="flex justify-between text-xs">
                                    <span className="font-medium text-text-main">
                                      {formatLabel(status)}
                                    </span>
                                    <span className="text-text-muted">
                                      {count}
                                    </span>
                                  </div>
                                  <div className="mt-1.5 h-2 rounded-full bg-surface-hover">
                                    <div
                                      className="h-2 rounded-full bg-primary"
                                      style={{
                                        width: `${(count / max) * 100}%`,
                                      }}
                                    />
                                  </div>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-xl border border-border-subtle bg-surface p-6">
                    <h3 className="text-base font-semibold">Monthly Revenue</h3>
                    {analytics.monthlyRevenue.length === 0 ? (
                      <p className="mt-4 text-sm text-text-muted">
                        No paid payments recorded yet.
                      </p>
                    ) : (
                      <ul className="mt-4 space-y-3">
                        {analytics.monthlyRevenue.map((month) => (
                          <li key={month._id}>
                            <div className="flex justify-between text-xs">
                              <span className="font-medium">{month._id}</span>
                              <span className="text-text-muted">
                                {formatCurrency(month.revenue)} ·{" "}
                                {month.payments} payments
                              </span>
                            </div>
                            <div className="mt-1.5 h-2 rounded-full bg-surface-hover">
                              <div
                                className="h-2 rounded-full bg-accent"
                                style={{
                                  width: `${
                                    (month.revenue /
                                      Math.max(
                                        1,
                                        ...analytics.monthlyRevenue.map(
                                          (item) => item.revenue,
                                        ),
                                      )) *
                                    100
                                  }%`,
                                }}
                              />
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="rounded-xl border border-border-subtle bg-surface p-6">
                    <h3 className="text-base font-semibold">Recent Orders</h3>
                    {analytics.recentOrders.length === 0 ? (
                      <p className="mt-4 text-sm text-text-muted">
                        No orders yet.
                      </p>
                    ) : (
                      <div className="mt-4 overflow-x-auto">
                        <table className="w-full min-w-[760px] text-left text-sm">
                          <thead>
                            <tr className="border-b border-border-subtle text-xs uppercase tracking-wider text-text-muted">
                              <th className="pb-3 pr-4 font-medium">
                                Reference
                              </th>
                              <th className="pb-3 pr-4 font-medium">Crop</th>
                              <th className="pb-3 pr-4 font-medium">Buyer</th>
                              <th className="pb-3 pr-4 font-medium">
                                Operator
                              </th>
                              <th className="pb-3 pr-4 font-medium">
                                Quantity
                              </th>
                              <th className="pb-3 pr-4 font-medium">Total</th>
                              <th className="pb-3 pr-4 font-medium">Status</th>
                              <th className="pb-3 pr-4 font-medium">Payment</th>
                              <th className="pb-3 font-medium">Date</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border-subtle">
                            {analytics.recentOrders.map((order) => (
                              <tr key={order._id}>
                                <td className="py-3 pr-4 text-xs font-medium">
                                  {order.tranId}
                                </td>
                                <td className="py-3 pr-4">{order.cropName}</td>
                                <td className="py-3 pr-4">
                                  <span className="block">
                                    {order.buyerName}
                                  </span>
                                  <span className="text-xs text-text-muted">
                                    {order.buyerEmail}
                                  </span>
                                </td>
                                <td className="py-3 pr-4">
                                  {order.operatorName}
                                </td>
                                <td className="py-3 pr-4">
                                  {formatWeight(order.quantityKg)}
                                </td>
                                <td className="py-3 pr-4 font-medium">
                                  {formatCurrency(order.totalAmount)}
                                </td>
                                <td className="py-3 pr-4">
                                  <Badge
                                    variant={
                                      ORDER_STATUS_STYLES[order.status] ??
                                      "neutral"
                                    }
                                  >
                                    {order.status}
                                  </Badge>
                                </td>
                                <td className="py-3 pr-4">
                                  <Badge
                                    variant={
                                      PAYMENT_STATUS_STYLES[
                                        order.paymentStatus
                                      ] ?? "neutral"
                                    }
                                  >
                                    {order.paymentStatus.replace("_", " ")}
                                  </Badge>
                                </td>
                                <td className="py-3 text-xs text-text-muted">
                                  {order.createdAt
                                    ? formatDate(order.createdAt)
                                    : "—"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </>
              )}
            </section>
          )}

          {activeTab === "operators" && (
            <section
              id="panel-operators"
              role="tabpanel"
              aria-label="Operators"
              className="space-y-5"
            >
              <div>
                <h2 className="text-xl font-bold">Operator Applications</h2>
                <p className="text-sm text-text-muted">
                  Review pending applications and reinstate previously rejected
                  operators.
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Operator application status"
                className="flex flex-wrap gap-2 border-b border-border-subtle pb-3"
              >
                {(
                  [
                    [
                      "pending",
                      `Pending Applications (${pendingOperators.length})`,
                    ],
                    [
                      "rejected",
                      `Rejected Applications (${rejectedOperators.length})`,
                    ],
                  ] as const
                ).map(([tab, label]) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={operatorTab === tab}
                    aria-controls={`panel-operators-${tab}`}
                    onClick={() => setOperatorTab(tab)}
                    className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                      operatorTab === tab
                        ? "bg-primary text-primary-foreground"
                        : "text-text-muted hover:bg-surface-hover hover:text-text-main"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {operatorTab === "pending" && (
                <div
                  id="panel-operators-pending"
                  role="tabpanel"
                  className="space-y-4"
                >
                  <div className="flex justify-end">
                    <Button
                      variant="outline"
                      size="sm"
                      isLoading={pendingOperatorsQuery.isFetching}
                      onClick={() => void pendingOperatorsQuery.refetch()}
                      leftIcon={
                        <RefreshCw className="h-4 w-4" aria-hidden="true" />
                      }
                    >
                      Refresh
                    </Button>
                  </div>
                  <OperatorListFeedback
                    isLoading={pendingOperatorsQuery.isLoading}
                    error={pendingOperatorsQuery.error}
                    isEmpty={pendingOperators.length === 0}
                    emptyMessage="No pending operator applications."
                    onRetry={() => void pendingOperatorsQuery.refetch()}
                  />
                  {pendingOperators.length > 0 && (
                    <div className="grid gap-4 md:grid-cols-2">
                      {pendingOperators.map((operator) => (
                        <OperatorApplicationCard
                          key={operator._id}
                          operator={operator}
                          actionId={operatorActionId}
                          isRejected={false}
                          onVerify={() =>
                            void handleOperatorAction(operator, "verify")
                          }
                          onReject={() =>
                            void handleOperatorAction(operator, "reject")
                          }
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {operatorTab === "rejected" && (
                <div
                  id="panel-operators-rejected"
                  role="tabpanel"
                  className="space-y-4"
                >
                  <div className="flex justify-end">
                    <Button
                      variant="outline"
                      size="sm"
                      isLoading={rejectedOperatorsQuery.isFetching}
                      onClick={() => void rejectedOperatorsQuery.refetch()}
                      leftIcon={
                        <RefreshCw className="h-4 w-4" aria-hidden="true" />
                      }
                    >
                      Refresh
                    </Button>
                  </div>
                  <OperatorListFeedback
                    isLoading={rejectedOperatorsQuery.isLoading}
                    error={rejectedOperatorsQuery.error}
                    isEmpty={rejectedOperators.length === 0}
                    emptyMessage="No rejected operator applications."
                    onRetry={() => void rejectedOperatorsQuery.refetch()}
                  />
                  {rejectedOperators.length > 0 && (
                    <div className="grid gap-4 md:grid-cols-2">
                      {rejectedOperators.map((operator) => (
                        <OperatorApplicationCard
                          key={operator._id}
                          operator={operator}
                          actionId={operatorActionId}
                          isRejected
                          onVerify={() =>
                            void handleOperatorAction(operator, "verify")
                          }
                          onReject={() =>
                            void handleOperatorAction(operator, "reject")
                          }
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {activeTab === "crops" && (
            <section
              id="panel-crops"
              role="tabpanel"
              aria-label="Crops"
              className="space-y-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-bold">Crop Catalog</h2>
                  <p className="text-sm text-text-muted">
                    Manage the crop list available for operator harvest batches.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    isLoading={cropsQuery.isFetching}
                    onClick={() => void cropsQuery.refetch()}
                    leftIcon={
                      <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    }
                  >
                    Refresh
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={openCreateCropForm}
                    leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
                  >
                    New Crop
                  </Button>
                </div>
              </div>

              {cropsQuery.isLoading ? (
                <p className="py-10 text-center text-sm text-text-muted">
                  Loading crops...
                </p>
              ) : cropsQuery.error ? (
                <div className="flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-sm text-destructive">
                  <AlertCircle className="h-5 w-5" aria-hidden="true" />
                  <p>{getErrorMessage(cropsQuery.error)}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void cropsQuery.refetch()}
                  >
                    Retry
                  </Button>
                </div>
              ) : crops.length === 0 ? (
                <div className="rounded-xl border border-border-subtle bg-surface py-12 text-center text-sm text-text-muted">
                  No crops yet. Create one to get started.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-border-subtle bg-surface">
                  <table className="w-full min-w-[820px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-border-subtle text-xs uppercase tracking-wider text-text-muted">
                        <th className="p-4 font-medium">Crop</th>
                        <th className="p-4 font-medium">Category</th>
                        <th className="p-4 font-medium">Season</th>
                        <th className="p-4 font-medium">Status</th>
                        <th className="p-4 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {crops.map((crop) => (
                        <tr key={crop._id}>
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <Image
                                src={crop.imageUrl}
                                alt={crop.name}
                                width={44}
                                height={44}
                                unoptimized
                                className="h-11 w-11 shrink-0 rounded-lg object-cover"
                              />
                              <div>
                                <p className="font-medium">{crop.name}</p>
                                <p className="max-w-md text-xs text-text-muted">
                                  {crop.description}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="p-4 text-xs">{crop.category}</td>
                          <td className="p-4 text-xs">{crop.season}</td>
                          <td className="p-4">
                            <Badge
                              variant={crop.isActive ? "accent" : "neutral"}
                            >
                              {crop.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </td>
                          <td className="p-4">
                            <div className="flex flex-wrap justify-end gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openEditCropForm(crop)}
                                leftIcon={
                                  <Pencil
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                }
                              >
                                Edit
                              </Button>
                              <Button
                                variant="secondary"
                                size="sm"
                                isLoading={cropActionId === crop._id}
                                onClick={() =>
                                  void handleToggleCropActive(crop)
                                }
                              >
                                {crop.isActive ? "Deactivate" : "Activate"}
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                isLoading={cropActionId === crop._id}
                                onClick={() => void handleDeleteCrop(crop)}
                                leftIcon={
                                  <Trash2
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                }
                              >
                                Delete
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {activeTab === "batches" && (
            <section
              id="panel-batches"
              role="tabpanel"
              aria-label="Batches"
              className="space-y-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-bold">All Harvest Batches</h2>
                  <p className="text-sm text-text-muted">
                    Read-only monitoring across all operators.
                  </p>
                </div>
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
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <label className="flex-1 text-sm font-medium text-text-main">
                  <span className="sr-only">Search batches</span>
                  <span className="relative block">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={batchSearch}
                      onChange={(event) => setBatchSearch(event.target.value)}
                      placeholder="Search crop, title, operator, farm, or district"
                      className="w-full rounded-lg border border-border-subtle bg-surface py-2.5 pl-9 pr-3.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
                    />
                  </span>
                </label>
                <label className="text-sm font-medium text-text-main">
                  <span className="sr-only">Filter by batch status</span>
                  <select
                    value={batchStatus}
                    onChange={(event) =>
                      setBatchStatus(event.target.value as "all" | BatchStatus)
                    }
                    className="w-full rounded-lg border border-border-subtle bg-surface px-3.5 py-2.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary sm:w-48"
                  >
                    <option value="all">All statuses</option>
                    <option value="open">Open</option>
                    <option value="dispatched">Dispatched</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </label>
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
              ) : visibleBatches.length === 0 ? (
                <div className="rounded-xl border border-border-subtle bg-surface py-12 text-center text-sm text-text-muted">
                  {batches.length === 0
                    ? "No harvest batches yet."
                    : "No batches match your search or filter."}
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-border-subtle bg-surface">
                  <table className="w-full min-w-[900px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-border-subtle text-xs uppercase tracking-wider text-text-muted">
                        <th className="p-4 font-medium">Crop / Batch</th>
                        <th className="p-4 font-medium">Operator</th>
                        <th className="p-4 font-medium">District</th>
                        <th className="p-4 font-medium">Quantity</th>
                        <th className="p-4 font-medium">Price / kg</th>
                        <th className="p-4 font-medium">Harvest Date</th>
                        <th className="p-4 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {visibleBatches.map((batch) => (
                        <tr key={batch._id}>
                          <td className="p-4">
                            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                              {batch.cropName}
                            </p>
                            <p className="font-medium">{batch.title}</p>
                          </td>
                          <td className="p-4">
                            <p className="font-medium">{batch.operatorName}</p>
                            <p className="text-xs text-text-muted">
                              {batch.farmName}
                            </p>
                          </td>
                          <td className="p-4 text-xs">{batch.district}</td>
                          <td className="p-4 text-xs">
                            {formatWeight(batch.availableKg)} /{" "}
                            {formatWeight(batch.totalKg)}
                          </td>
                          <td className="p-4 font-medium">
                            {formatCurrency(batch.pricePerKg)}
                          </td>
                          <td className="p-4 text-xs">
                            {formatDate(batch.harvestDate)}
                          </td>
                          <td className="p-4">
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
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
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
          aria-labelledby="crop-form-title"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border-subtle bg-surface p-6 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="crop-form-title"
                  className="text-xl font-bold text-text-main"
                >
                  {editingCrop ? "Edit Crop" : "New Crop"}
                </h2>
                <p className="mt-1 text-sm text-text-muted">
                  Fields marked with * are required.
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={closeCropForm}
                aria-label="Close crop form"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
              >
                <AlertCircle
                  className="h-4 w-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCropSubmit} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-text-main">
                  Name <span className="text-destructive">*</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={cropForm.name}
                    onChange={(event) =>
                      setCropForm((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </label>

                <label className="block text-sm font-medium text-text-main">
                  Category <span className="text-destructive">*</span>
                  <select
                    required
                    value={cropForm.category}
                    onChange={(event) =>
                      setCropForm((current) => ({
                        ...current,
                        category: event.target.value as CropCategory,
                      }))
                    }
                    className={INPUT_CLASS}
                  >
                    {CROP_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-sm font-medium text-text-main">
                  Season <span className="text-destructive">*</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={cropForm.season}
                    onChange={(event) =>
                      setCropForm((current) => ({
                        ...current,
                        season: event.target.value,
                      }))
                    }
                    placeholder="e.g. Winter"
                    className={INPUT_CLASS}
                  />
                </label>

                <label className="block text-sm font-medium text-text-main">
                  Image URL <span className="text-destructive">*</span>
                  <input
                    type="url"
                    required
                    value={cropForm.imageUrl}
                    onChange={(event) =>
                      setCropForm((current) => ({
                        ...current,
                        imageUrl: event.target.value,
                      }))
                    }
                    placeholder="https://example.com/crop.jpg"
                    className={INPUT_CLASS}
                  />
                </label>
              </div>

              <label className="block text-sm font-medium text-text-main">
                Description <span className="text-destructive">*</span>
                <textarea
                  required
                  minLength={10}
                  maxLength={1000}
                  rows={3}
                  value={cropForm.description}
                  onChange={(event) =>
                    setCropForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border-subtle pt-4">
                <Button variant="outline" size="md" onClick={closeCropForm}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={isSubmittingCrop}
                >
                  {editingCrop ? "Save Changes" : "Create Crop"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
