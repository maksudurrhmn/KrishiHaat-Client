"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { getErrorMessage } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import type { AdminAnalytics, AdminOrder, AdminOrderSummary, AdminUser, Batch, Crop, PendingOperator } from "@/types";
import { useRef, useState } from "react";
import { toast } from "sonner";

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

export function useAdminOrderSummary() {
  return useQuery({
    queryKey: ["admin", "order-summary"],
    queryFn: async () => {
      const response = await apiClient.get<AdminOrderSummary>(
        "/api/orders/admin/summary",
        { authenticated: true },
      );
      return response.data ?? { totalRevenue: 0, paidOrders: 0 };
    },
    enabled: useAdminAccess(),
  });
}

export function useAdminOrders() {
  return useQuery({
    queryKey: ["admin", "orders"],
    queryFn: async () => {
      const response = await apiClient.get<AdminOrder[]>(
        "/api/orders/admin/all",
        { authenticated: true },
      );
      return Array.isArray(response.data) ? response.data : [];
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

export function useAdminBatches(status?: "open" | "closed") {
  return useQuery({
    queryKey: ["admin", "batches", status ?? "all"],
    queryFn: async () => {
      const response = await apiClient.get<Batch[]>("/api/batches/admin/all", {
        authenticated: true,
        params: status ? { status } : undefined,
      });
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: useAdminAccess(),
  });
}

export function useAdminUsers() {
  return useQuery({
    queryKey: ["admin", "users"],
    queryFn: async () => {
      const response = await apiClient.get<AdminUser[]>(
        "/api/users/admin/all",
        { authenticated: true },
      );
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
        queryClient.invalidateQueries({ queryKey: ["admin", "users"] }),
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
