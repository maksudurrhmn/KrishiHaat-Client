"use client";

import { useAuth } from "@/providers/auth-provider";
import { ROLE_PREFIXES } from "@/components/features/dashboard/dashboard-nav";
import { SiteFooter } from "@/components/shared/site-footer";
import { SiteHeader } from "@/components/shared/site-header";
import { Button, Container } from "@/components/ui";
import { safeCallbackPath } from "@/lib/utils";
import { Eye, EyeOff, Lock, Mail, ArrowRight, AlertCircle, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent, Suspense } from "react";

function LoginForm() {
  const { signIn, user, isAuthenticated, isAuthPending } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackURL = safeCallbackPath(searchParams.get("callbackURL"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthPending || !isAuthenticated || !user) return;
    router.replace(callbackURL ?? ROLE_PREFIXES[user.role]);
  }, [callbackURL, isAuthPending, isAuthenticated, router, user]);

  if (isAuthPending || (isAuthenticated && user)) {
    return (
      <div className="flex h-64 items-center justify-center" role="status" aria-label="Redirecting">
        <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
      </div>
    );
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage("Please enter both email and password.");
      return;
    }

    try {
      setIsLoading(true);
      const result = await signIn({
        email: trimmedEmail,
        password,
      });

      if (result.error) {
        setErrorMessage(
          result.error.message || "Invalid email or password. Please try again.",
        );
        setIsLoading(false);
        return;
      }

      if (callbackURL) {
        router.replace(callbackURL);
      } else {
        router.replace("/dashboard");
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "An unexpected sign-in error occurred.",
      );
      setIsLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-border-subtle bg-surface p-6 sm:p-8 shadow-xs">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-text-main">
          Welcome Back
        </h1>
        <p className="mt-1.5 text-sm text-text-muted">
          Sign in to your KrishiHaat buyer or operator account
        </p>
      </div>

      {errorMessage && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-destructive text-sm">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="email"
            className="block text-sm font-medium text-text-main mb-1.5"
          >
            Email Address
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-text-muted pointer-events-none">
              <Mail className="h-4 w-4" aria-hidden="true" />
            </span>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="buyer@example.com"
              className="w-full rounded-lg border border-border-subtle bg-background py-2.5 pl-10 pr-3.5 text-sm text-text-main placeholder:text-text-muted focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-sm font-medium text-text-main mb-1.5"
          >
            Password
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-text-muted pointer-events-none">
              <Lock className="h-4 w-4" aria-hidden="true" />
            </span>
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-border-subtle bg-background py-2.5 pl-10 pr-10 text-sm text-text-main placeholder:text-text-muted focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-text-muted hover:text-text-main cursor-pointer"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={isLoading}
          className="w-full mt-2"
          rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
        >
          Sign In
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-text-muted">
        New here?{" "}
        <Link href="/register" className="font-semibold text-primary hover:underline">
          Register
        </Link>
      </p>

      <div className="mt-6 border-t border-border-subtle pt-6 text-center text-xs text-text-muted">
        Secure authentication powered by Better Auth &amp; JWT.
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-text-main">
      <SiteHeader />

      <main className="flex flex-1 items-center justify-center py-10 px-4 sm:py-14">
        <Container className="max-w-md w-full">
          <Suspense
            fallback={
              <div className="flex h-64 items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
              </div>
            }
          >
            <LoginForm />
          </Suspense>
        </Container>
      </main>

      <SiteFooter />
    </div>
  );
}
