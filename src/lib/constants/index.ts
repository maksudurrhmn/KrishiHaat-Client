import type { BatchStatus, OrderPaymentStatus, OrderStatus, UserRole } from "@/types";

export const USER_ROLES = {
  BUYER: "user",
  OPERATOR: "operator",
  ADMIN: "admin",
} as const satisfies Record<string, UserRole>;

export const CROP_CATEGORIES = [
  "Fruit",
  "Vegetable",
  "Rice & Grain",
  "Fish",
  "Honey & Dairy",
  "Spice",
] as const;

export const BATCH_STATUSES = {
  OPEN: "open",
  DISPATCHED: "dispatched",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
} as const satisfies Record<string, BatchStatus>;

export const ORDER_STATUSES = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  DISPATCHED: "dispatched",
  DELIVERED: "delivered",
  FAILED: "failed",
  CANCELLED: "cancelled",
} as const satisfies Record<string, OrderStatus>;

export const PAYMENT_STATUSES = {
  UNPAID: "unpaid",
  PAID: "paid",
  REFUND_PENDING: "refund_pending",
} as const satisfies Record<string, OrderPaymentStatus>;

export const APP_CONFIG = {
  NAME: "KrishiHaat",
  TAGLINE: "Farm-to-Home Harvest Pre-Order Platform",
  DESCRIPTION:
    "Direct harvest pre-orders connecting local farmers to home buyers across Bangladesh.",
} as const;
