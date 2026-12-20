"use client";

import { useAuth } from "@/providers/auth-provider";
import { Button, Container } from "@/components/ui";
import { cn } from "@/lib/utils";
import { Loader2, LogOut, ArrowRight, Clock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function OperatorDashboardPage() {
  const { user, isAuthPending, isAuthenticated, signOut } = useAuth();
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    if (!isAuthPending && (!isAuthenticated || !user)) {
      router.replace("/login?callbackURL=/operator");
    } else if (!isAuthPending && user && user.role !== "operator") {
      router.replace(user.role === "user" ? "/buyer" : "/login");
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

  if (isAuthPending || !user || user.role !== "operator") {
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
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-xs font-bold text-sm">
              KO
            </span>
            <div>
              <h1 className="text-base font-semibold">Operator Portal</h1>
              <p className="text-xs text-text-muted">{user.farmName || "Farm Management"}</p>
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
                <div className="flex items-center gap-2 mb-2">
                  <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                    Farm Operator
                  </span>
                  <span className={cn(
                    "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold",
                    user.isVerified ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                  )}>
                    {user.isVerified ? "Verified Operator" : "Pending Verification"}
                  </span>
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-text-main">
                  {user.farmName || "Farm Dashboard"}
                </h2>
                <p className="mt-1 text-sm text-text-muted">
                  Manage your harvest batches, fulfill incoming pre-orders, and monitor harvest yields.
                </p>
              </div>
              <Button
                variant="primary"
                size="md"
                onClick={() => router.push("/")}
                rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              >
                View Marketplace
              </Button>
            </div>
          </div>

          {!user.isVerified && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" aria-hidden="true" />
                <div className="text-sm">
                  <span className="font-semibold">Account Pending Verification:</span> Your operator account is registered successfully. An administrator will review and verify your farm details before batches can be published.
                </div>
              </div>
            </div>
          )}

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border border-border-subtle bg-surface p-6">
              <h3 className="text-base font-semibold">Active Batches</h3>
              <p className="mt-1 text-xs text-text-muted">Your published harvest batches.</p>
              <div className="mt-4 py-8 text-center text-sm text-text-muted">
                No active batches published yet.
              </div>
            </div>
            <div className="rounded-xl border border-border-subtle bg-surface p-6">
              <h3 className="text-base font-semibold">Incoming Orders</h3>
              <p className="mt-1 text-xs text-text-muted">Pre-orders from buyers.</p>
              <div className="mt-4 py-8 text-center text-sm text-text-muted">
                No orders received yet.
              </div>
            </div>
            <div className="rounded-xl border border-border-subtle bg-surface p-6">
              <h3 className="text-base font-semibold">Farm Profile</h3>
              <p className="mt-1 text-xs text-text-muted">Farm and contact details.</p>
              <div className="mt-4 space-y-1 text-xs text-text-muted">
                <p>Farm Name: <span className="font-medium text-text-main">{user.farmName || "Not specified"}</span></p>
                <p>District: <span className="font-medium text-text-main">{user.district || "Not specified"}</span></p>
                <p>Phone: <span className="font-medium text-text-main">{user.phone || "Not provided"}</span></p>
              </div>
            </div>
          </div>
        </Container>
      </main>
    </div>
  );
}
