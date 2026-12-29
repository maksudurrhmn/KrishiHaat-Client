"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { useAuth } from "@/providers/auth-provider";
import type { Batch, Crop, Order } from "@/types";

export function useOperatorAccess() {
  const { user, isAuthenticated } = useAuth();
  const isOperator = isAuthenticated && user?.role === "operator";
  // ponytail: legacy verified operators predate applicationStatus, so
  // isVerified remains the positive signal unless status is explicitly rejected.
  const isRejectedOperator = user?.applicationStatus === "rejected";
  const isVerifiedOperator = user?.isVerified === true && !isRejectedOperator;

  return {
    user,
    isOperator,
    isRejectedOperator,
    isVerifiedOperator,
    canMutate: isOperator && isVerifiedOperator,
  };
}

export function useOperatorCrops(enabled: boolean) {
  return useQuery({
    queryKey: ["crops"],
    queryFn: async () => {
      const response = await apiClient.get<Crop[]>("/api/crops");
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled,
  });
}

export function useOperatorBatches(enabled: boolean) {
  return useQuery({
    queryKey: ["operator", "batches"],
    queryFn: async () => {
      const response = await apiClient.get<Batch[]>(
        "/api/batches/operator/my",
        { authenticated: true },
      );
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled,
  });
}

export function useOperatorOrders(enabled: boolean) {
  return useQuery({
    queryKey: ["operator", "orders"],
    queryFn: async () => {
      const response = await apiClient.get<Order[]>(
        "/api/orders/operator/my",
        { authenticated: true },
      );
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled,
  });
}

export function useOperatorSummary(enabled: boolean) {
  return useQuery({
    queryKey: ["operator", "summary"],
    queryFn: async () => {
      const response = await apiClient.get<import("@/types").OperatorOrderSummary>(
        "/api/orders/operator/summary",
        { authenticated: true },
      );
      return response.data ?? { totalRevenue: 0, paidOrders: 0 };
    },
    enabled,
  });
}

// ponytail: uses loaded orders to hide ineligible deletes; backend delete
// checks confirmed orders authoritatively, so stale data yields a 409.
export function canDeleteBatch(
  batch: Batch,
  orders: readonly Order[],
  canMutate: boolean,
): boolean {
  return (
    canMutate &&
    batch.status === "open" &&
    !orders.some(
      (order) =>
        typeof order.batchId === "string" &&
        order.batchId === batch._id &&
        order.status === "confirmed",
    )
  );
}
