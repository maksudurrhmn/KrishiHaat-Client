import type { LucideIcon } from "lucide-react";
import {
  CreditCard,
  Layers3,
  LayoutDashboard,
  Package,
  PlusCircle,
  Receipt,
  ShoppingBag,
  User,
  Users,
  Wheat,
} from "lucide-react";
import type { UserRole } from "@/types";

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  user: "Buyer",
  operator: "Farm Operator",
  admin: "Administrator",
};

// Buyer and operator are migrated; admin still serves the legacy dashboard.
export const ROLE_PREFIXES: Record<UserRole, string> = {
  user: "/dashboard/user",
  operator: "/dashboard/operator",
  admin: "/dashboard/admin",
};

export const LEGACY_DASHBOARDS: Record<UserRole, string> = {
  user: "/dashboard/user",
  operator: "/dashboard/operator",
  admin: "/admin",
};

const ROLE_NAV: Record<UserRole, readonly DashboardNavItem[]> = {
  user: [
    { label: "Overview", href: "/dashboard/user", icon: LayoutDashboard },
    { label: "My Orders", href: "/dashboard/user/orders", icon: ShoppingBag },
    {
      label: "Payment History",
      href: "/dashboard/user/payments",
      icon: CreditCard,
    },
  ],
  operator: [
    { label: "Overview", href: "/dashboard/operator", icon: LayoutDashboard },
    {
      label: "Add Batch",
      href: "/dashboard/operator/add-batch",
      icon: PlusCircle,
    },
    {
      label: "My Batches",
      href: "/dashboard/operator/my-batches",
      icon: Layers3,
    },
    {
      label: "Orders",
      href: "/dashboard/operator/orders",
      icon: ShoppingBag,
    },
  ],
  admin: [
    { label: "Overview", href: "/dashboard/admin", icon: LayoutDashboard },
    { label: "Manage Crops", href: "/dashboard/admin/crops", icon: Wheat },
    { label: "Manage Users", href: "/dashboard/admin/users", icon: Users },
    { label: "All Batches", href: "/dashboard/admin/batches", icon: Package },
    {
      label: "Transactions",
      href: "/dashboard/admin/transactions",
      icon: Receipt,
    },
  ],
};

const PROFILE_ITEM: DashboardNavItem = {
  label: "Profile",
  href: "/dashboard/profile",
  icon: User,
};

export function navItemsForRole(role: UserRole): DashboardNavItem[] {
  return [...ROLE_NAV[role], PROFILE_ITEM];
}

/** Longest matching nav href wins so /user/orders does not highlight /user. */
export function activeNavHref(
  pathname: string,
  items: readonly DashboardNavItem[],
): string | null {
  return (
    items
      .filter(
        (item) =>
          pathname === item.href || pathname.startsWith(`${item.href}/`),
      )
      .sort((a, b) => b.href.length - a.href.length)[0]?.href ?? null
  );
}
