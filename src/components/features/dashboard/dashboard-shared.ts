"use client";

import { useQuery } from "@tanstack/react-query";
import type { BadgeVariant } from "@/components/ui/badge";
import { apiClient } from "@/lib/api/client";
import type { Batch, OrderPaymentStatus, OrderStatus } from "@/types";

export const INPUT_CLASS =
  "mt-1.5 w-full rounded-lg border border-border-subtle bg-background px-3.5 py-2.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary";

export const ORDER_STATUS_STYLES: Record<OrderStatus, BadgeVariant> = {
  pending: "neutral",
  confirmed: "accent",
  dispatched: "primary",
  delivered: "primary",
  failed: "destructive",
  cancelled: "destructive",
};

export const PAYMENT_STATUS_STYLES: Record<OrderPaymentStatus, BadgeVariant> = {
  unpaid: "neutral",
  paid: "accent",
  refund_pending: "destructive",
};

export const formatLabel = (value: string): string =>
  value.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());

export function batchQueryOptions(id: string) {
  return {
    queryKey: ["batch", id],
    queryFn: async () => {
      const response = await apiClient.get<Batch>(`/api/batches/${id}`);
      return response.data ?? null;
    },
  };
}

export function useBatch(id: string) {
  return useQuery({ ...batchQueryOptions(id), enabled: Boolean(id) });
}
