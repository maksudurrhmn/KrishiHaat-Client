"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { getErrorMessage } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import type { Order } from "@/types";
import { useRef, useState } from "react";

export function useBuyerOrders() {
  const { user, isAuthenticated } = useAuth();

  return useQuery({
    queryKey: ["buyer", "orders"],
    queryFn: async () => {
      const response = await apiClient.get<Order[]>("/api/orders/my", {
        authenticated: true,
      });
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: isAuthenticated && user?.role === "user",
  });
}

export function useBuyerSummary() {
  const { user, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ["buyer", "summary"],
    queryFn: async () => {
      const response = await apiClient.get<import("@/types").BuyerOrderSummary>(
        "/api/orders/my/summary",
        { authenticated: true },
      );
      return response.data ?? { totalSpent: 0, paidOrders: 0 };
    },
    enabled: isAuthenticated && user?.role === "user",
  });
}

export function useBuyerOrderPayment() {
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const handlePayOrder = async (orderId: string) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPayingOrderId(orderId);
    setPayError(null);
    try {
      const response = await apiClient.post<{ checkoutUrl: string }>(
        "/api/payments/create-checkout-session",
        { orderId },
        { authenticated: true },
      );
      if (!response.data?.checkoutUrl)
        throw new Error("Stripe checkout URL was not returned.");
      window.location.assign(response.data.checkoutUrl);
    } catch (error) {
      setPayError(getErrorMessage(error));
    } finally {
      submittingRef.current = false;
      setPayingOrderId(null);
    }
  };

  return { payingOrderId, payError, handlePayOrder };
}
