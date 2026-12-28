"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { useAuth } from "@/providers/auth-provider";
import type {
  ApiErrorResponse,
  Batch,
  Crop,
  Order,
  OrderPaymentStatus,
  OrderStatus,
} from "@/types";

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

export function useOperatorAccess() {
  const { user, isAuthenticated, isAuthPending } = useAuth();
  const isOperator = isAuthenticated && user?.role === "operator";
  // ponytail: legacy verified operators predate applicationStatus, so
  // isVerified remains the positive signal unless status is explicitly rejected.
  const isRejectedOperator = user?.applicationStatus === "rejected";
  const isVerifiedOperator = user?.isVerified === true && !isRejectedOperator;

  return {
    user,
    isAuthPending,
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
