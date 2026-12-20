// ==========================================
// User & Auth Types
// ==========================================

export type UserRole = "user" | "operator" | "admin";

export interface User {
  _id: string;
  id?: string;
  name: string;
  email: string;
  role: UserRole;
  isVerified: boolean;
  phone?: string;
  district?: string;
  address?: string;
  farmName?: string;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Authenticated user returned by the Better Auth session endpoints.
 *
 * Better Auth identifies users by `id` rather than Mongo's `_id`, and its
 * HTTP responses serialize timestamps as ISO strings.
 */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  role: UserRole;
  phone?: string | null;
  district?: string | null;
  address?: string | null;
  farmName?: string | null;
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Current Better Auth session returned alongside {@link AuthUser}.
 */
export interface AuthSession {
  id: string;
  token: string;
  userId: string;
  expiresAt: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: string;
  updatedAt: string;
}

import type { CROP_CATEGORIES } from "@/lib/constants";

// ==========================================
// Crop Types
// ==========================================

export type CropCategory = (typeof CROP_CATEGORIES)[number];

export interface Crop {
  _id: string;
  name: string;
  category: CropCategory;
  imageUrl: string;
  season: string;
  description: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

// ==========================================
// Batch Types
// ==========================================

export type BatchStatus = "open" | "dispatched" | "delivered" | "cancelled";

export interface Batch {
  _id: string;
  cropId: string | Crop;
  cropName: string;
  category: string;
  title: string;
  description: string;
  imageUrl: string;
  district: string;
  harvestDate: string;
  totalKg: number;
  availableKg: number;
  pricePerKg: number;
  minOrderKg: number;
  deliveryCharge: number;
  status: BatchStatus;
  operatorId: string;
  operatorName: string;
  operatorEmail: string;
  farmName: string;
  createdAt?: string;
  updatedAt?: string;
}

// ==========================================
// Order Types
// ==========================================

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "dispatched"
  | "delivered"
  | "failed"
  | "cancelled";

export type OrderPaymentStatus = "unpaid" | "paid" | "refund_pending";

export interface Order {
  _id: string;
  batchId: string | Batch;
  cropName: string;
  batchTitle: string;
  buyerId: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  deliveryAddress: string;
  deliveryDistrict: string;
  operatorId: string;
  operatorName: string;
  operatorEmail: string;
  quantityKg: number;
  pricePerKg: number;
  deliveryCharge: number;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  tranId: string;
  createdAt?: string;
  updatedAt?: string;
}

// ==========================================
// Payment Types
// ==========================================

export type PaymentRecordStatus =
  | "pending"
  | "paid"
  | "failed"
  | "cancelled"
  | "refunded";

export interface Payment {
  _id: string;
  orderId: string | Order;
  batchId: string | Batch;
  tranId: string;
  sessionId: string;
  amount: number;
  currency: string;
  status: PaymentRecordStatus;
  buyerEmail: string;
  operatorEmail: string;
  cropName: string;
  stripePaymentIntentId?: string | null;
  paidAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

// ==========================================
// API Response Wrapper Types
// ==========================================

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: Record<string, string[] | string>;
  statusCode?: number;
}
