import { apiClient } from "@/lib/api/client";
import { getErrorMessage } from "@/lib/utils";
import type { Order } from "@/types";

export function canCancelOrder(
  order: Order,
  role: "user" | "operator",
): boolean {
  if (order.status === "cancelled" || order.status === "delivered") return false;
  if (role === "user") return order.status === "pending" || order.status === "confirmed";
  return (
    order.status === "pending" ||
    order.status === "confirmed" ||
    order.status === "dispatched"
  );
}

export async function cancelOrderRequest(orderId: string): Promise<Order> {
  const res = await apiClient.patch<Order>(`/api/orders/${orderId}/cancel`, undefined, {
    authenticated: true,
  });
  if (!res.data) throw new Error("Order was not returned.");
  return res.data;
}

export function cancelOrderError(error: unknown): string {
  return getErrorMessage(error);
}
