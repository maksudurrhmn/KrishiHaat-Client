// ==========================================
// User & Auth Types
// ==========================================

export type UserRole = "user" | "operator" | "admin";

export type OperatorApplicationStatus = "pending" | "verified" | "rejected";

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
  applicationStatus?: OperatorApplicationStatus | null;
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

export type BatchStatus =
  | "open"
  | "closed"
  | "dispatched"
  | "delivered"
  | "cancelled";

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

// ==========================================
// Admin Types
// ==========================================

export interface PendingOperator {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  district?: string;
  address?: string;
  farmName?: string;
  isVerified: boolean;
  applicationStatus?: OperatorApplicationStatus;
  createdAt?: string;
}

export interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string | null;
  district?: string | null;
  address?: string | null;
  farmName?: string | null;
  isVerified?: boolean;
  applicationStatus?: OperatorApplicationStatus | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminOverview {
  totalUsers: number;
  totalBuyers: number;
  totalOperators: number;
  verifiedOperators: number;
  pendingOperators: number;
  totalAdmins: number;
  totalCrops: number;
  activeCrops: number;
  totalBatches: number;
  openBatches: number;
  dispatchedBatches: number;
  deliveredBatches: number;
  cancelledBatches: number;
  totalOrders: number;
  totalPayments: number;
  totalRevenue: number;
}

export interface AdminMonthlyRevenue {
  _id: string;
  revenue: number;
  payments: number;
}

export interface AdminRecentOrder {
  _id: string;
  tranId: string;
  cropName: string;
  buyerName: string;
  buyerEmail: string;
  operatorName: string;
  quantityKg: number;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  createdAt?: string;
}

export interface AdminTopFarmerGroup {
  operatorId: string;
  groupName: string;
  operatorName: string;
  totalRevenue: number;
  paidOrders: number;
}

export interface AdminAnalytics {
  overview: AdminOverview;
  orderStatusBreakdown: Record<string, number>;
  paymentStatusBreakdown: Record<string, number>;
  monthlyRevenue: AdminMonthlyRevenue[];
  topFarmerGroups: AdminTopFarmerGroup[];
  recentOrders: AdminRecentOrder[];
}

export interface BuyerOrderSummary {
  totalSpent: number;
  paidOrders: number;
}

export interface OperatorOrderSummary {
  totalRevenue: number;
  paidOrders: number;
}

export interface AdminOrderSummary {
  totalRevenue: number;
  paidOrders: number;
}

export interface AdminOrder {
  _id: string;
  tranId: string;
  cropName: string;
  batchTitle: string;
  batchId: string;
  buyerId: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  operatorId: string;
  operatorName: string;
  operatorEmail: string;
  quantityKg: number;
  pricePerKg: number;
  deliveryCharge: number;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  createdAt?: string;
  updatedAt?: string;
}
