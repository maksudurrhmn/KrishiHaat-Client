"use client";

import { useAuth } from "@/providers/auth-provider";
import { Button, Container } from "@/components/ui";
import { Loader2, LogOut, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function BuyerDashboardPage() {
  const { user, isAuthPending, isAuthenticated, signOut } = useAuth();
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    if (!isAuthPending && (!isAuthenticated || !user)) {
      router.replace("/login?callbackURL=/buyer");
    } else if (!isAuthPending && user && user.role !== "user") {
      router.replace(user.role === "operator" ? "/operator" : "/login");
    }
  }, [isAuthenticated, isAuthPending, router, user]);

  const handleSignOut = async () => {
    try {
      setIsSigningOut(true);
      await signOut();
      router.replace("/login");
    } catch {
      setIsSigningOut(false);
    }
  };

  if (isAuthPending || !user || user.role !== "user") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-text-main">
      <header className="border-b border-border-subtle bg-surface">
        <Container className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs font-bold text-sm">
              KB
            </span>
            <div>
              <h1 className="text-base font-semibold">Buyer Portal</h1>
              <p className="text-xs text-text-muted">KrishiHaat Marketplace</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-sm font-medium text-text-main">{user.name}</span>
              <span className="text-xs text-text-muted">{user.email}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              isLoading={isSigningOut}
              onClick={handleSignOut}
              leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
            >
              Sign Out
            </Button>
          </div>
        </Container>
      </header>

      <main className="py-8">
        <Container className="space-y-6">
          <div className="rounded-2xl border border-border-subtle bg-surface p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center rounded-full bg-accent-light px-3 py-1 text-xs font-semibold text-accent mb-2">
                  Buyer Account
                </span>
                <h2 className="text-2xl font-bold tracking-tight text-text-main">
                  Welcome back, {user.name}!
                </h2>
                <p className="mt-1 text-sm text-text-muted">
                  Browse harvest pre-orders, track active deliveries, and manage your farm-to-home orders.
                </p>
              </div>
              <Button
                variant="primary"
                size="md"
                onClick={() => router.push("/#harvests")}
                rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              >
                Browse Harvests
              </Button>
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border border-border-subtle bg-surface p-6">
              <h3 className="text-base font-semibold">Active Pre-Orders</h3>
              <p className="mt-1 text-xs text-text-muted">Track your ordered farm batches.</p>
              <div className="mt-4 py-8 text-center text-sm text-text-muted">
                No active pre-orders found.
              </div>
            </div>
            <div className="rounded-xl border border-border-subtle bg-surface p-6">
              <h3 className="text-base font-semibold">Delivery Address</h3>
              <p className="mt-1 text-xs text-text-muted">Primary delivery location in {user.district || "Bangladesh"}.</p>
              <div className="mt-4 text-sm font-medium text-text-main">
                {user.address ? `${user.address}, ${user.district}` : user.district || "Not specified"}
              </div>
            </div>
            <div className="rounded-xl border border-border-subtle bg-surface p-6">
              <h3 className="text-base font-semibold">Account Details</h3>
              <p className="mt-1 text-xs text-text-muted">Contact & verification info.</p>
              <div className="mt-4 space-y-1 text-xs text-text-muted">
                <p>Phone: <span className="font-medium text-text-main">{user.phone || "Not provided"}</span></p>
                <p>Email Verified: <span className="font-medium text-text-main">{user.emailVerified ? "Yes" : "No"}</span></p>
              </div>
            </div>
          </div>
        </Container>
      </main>
    </div>
  );
}
