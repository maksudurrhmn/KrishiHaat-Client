"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { useAuth } from "@/providers/auth-provider";
import type {
  AdminAnalytics,
  ApiErrorResponse,
  Batch,
  Crop,
  OrderPaymentStatus,
  OrderStatus,
  PendingOperator,
} from "@/types";
import { useRef, useState } from "react";
import { toast } from "sonner";

export const INPUT_CLASS =
  "mt-1.5 w-full rounded-lg border border-border-subtle bg-background px-3.5 py-2.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary";

export const ORDER_STATUS_STYLES: Record<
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

export const PAYMENT_STATUS_STYLES: Record<
  OrderPaymentStatus,
  "primary" | "accent" | "neutral" | "destructive"
> = {
  unpaid: "neutral",
  paid: "accent",
  refund_pending: "destructive",
};

export const getErrorMessage = (error: unknown): string => {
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

export const formatLabel = (value: string): string =>
  value.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());

export function useAdminAccess() {
  const { user, isAuthenticated } = useAuth();
  return isAuthenticated && user?.role === "admin";
}

export function useAdminAnalytics() {
  return useQuery({
    queryKey: ["admin", "analytics"],
    queryFn: async () => {
      const response = await apiClient.get<AdminAnalytics>(
        "/api/analytics/admin",
        { authenticated: true },
      );
      if (!response.data) throw new Error("Analytics data was not returned.");
      return response.data;
    },
    enabled: useAdminAccess(),
  });
}

export function useAdminPendingOperators() {
  return useQuery({
    queryKey: ["admin", "pending-operators"],
    queryFn: async () => {
      const response = await apiClient.get<PendingOperator[]>(
        "/api/users/admin/pending-operators",
        { authenticated: true },
      );
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: useAdminAccess(),
  });
}

export function useAdminRejectedOperators() {
  return useQuery({
    queryKey: ["admin", "rejected-operators"],
    queryFn: async () => {
      const response = await apiClient.get<PendingOperator[]>(
        "/api/users/admin/rejected-operators",
        { authenticated: true },
      );
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: useAdminAccess(),
  });
}

export function useAdminCrops() {
  return useQuery({
    queryKey: ["admin", "crops"],
    queryFn: async () => {
      const response = await apiClient.get<Crop[]>("/api/crops/admin/all", {
        authenticated: true,
      });
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: useAdminAccess(),
  });
}

export function useAdminBatches() {
  return useQuery({
    queryKey: ["admin", "batches"],
    queryFn: async () => {
      const response = await apiClient.get<Batch[]>("/api/batches/admin/all", {
        authenticated: true,
      });
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: useAdminAccess(),
  });
}

/** ponytail: refetches both operator lists to keep tab counts accurate; analytics refreshes via query key. */
export function useAdminOperatorActions() {
  const queryClient = useQueryClient();
  const [actionId, setActionId] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const handleAction = async (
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
    setActionId(operator._id);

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
        queryClient.invalidateQueries({ queryKey: ["admin", "pending-operators"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "rejected-operators"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "analytics"] }),
      ]);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      submittingRef.current = false;
      setActionId(null);
    }
  };

  return { actionId, handleAction };
}
