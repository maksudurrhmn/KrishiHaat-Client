"use client";

import { useAuth } from "@/providers/auth-provider";
import { Container } from "@/components/ui";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function DashboardGatePage() {
  const { user, isAuthPending, isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isAuthPending) return;

    if (!isAuthenticated || !user) {
      router.replace("/login");
      return;
    }

    if (user.role === "admin") {
      router.replace("/dashboard/admin");
    } else if (user.role === "operator") {
      router.replace("/dashboard/operator");
    } else {
      router.replace("/dashboard/user");
    }
  }, [isAuthenticated, isAuthPending, router, user]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <Container className="flex flex-col items-center justify-center text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-light text-accent shadow-xs mb-4">
          <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
        </div>
        <h1 className="text-lg font-semibold text-text-main">
          Redirecting to your dashboard...
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Please wait while we verify your session and role.
        </p>
      </Container>
    </div>
  );
}
