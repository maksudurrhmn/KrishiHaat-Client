"use client";

import { useAuth } from "@/providers/auth-provider";
import { authClient } from "@/lib/auth/client";
import { Badge, Button, ButtonLink, Container } from "@/components/ui";
import { AlertCircle, CheckCircle2, Sprout, User } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type { AuthUser } from "@/types";
import Link from "next/link";

function initials(name?: string) {
  return (
    (name || "U")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "U"
  );
}

type FormState = {
  name: string;
  phone: string;
  district: string;
  address: string;
  farmName: string;
  image: string;
};

function formFromUser(user: AuthUser): FormState {
  return {
    name: user.name ?? "",
    phone: user.phone ?? "",
    district: user.district ?? "",
    address: user.address ?? "",
    farmName: user.farmName ?? "",
    image: user.image ?? "",
  };
}

function ProfileForm({
  user,
  onSaved,
}: {
  user: AuthUser;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState<FormState>(() => formFromUser(user));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const isOperator = user.role === "operator";
  const set =
    (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  const reset = () => {
    setForm(formFromUser(user));
    setError(null);
    setSuccess(null);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      setError("Name is required.");
      return;
    }
    if (isOperator && !form.farmName.trim()) {
      setError("Farm name is required for operator accounts.");
      return;
    }
    setSaving(true);
    try {
      const result = await authClient.updateUser({
        name: trimmedName,
        phone: form.phone.trim() || undefined,
        district: form.district.trim() || undefined,
        address: form.address.trim() || undefined,
        image: form.image.trim() || undefined,
        ...(isOperator ? { farmName: form.farmName.trim() } : {}),
      } as Parameters<typeof authClient.updateUser>[0]);
      if (result.error)
        throw new Error(result.error.message || "Could not update profile.");
      await onSaved();
      setSuccess("Profile updated.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update profile.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-border-subtle bg-surface p-6"
    >
      <div className="flex items-center gap-2">
        <User className="h-5 w-5 text-accent" aria-hidden="true" />
        <h2 className="text-lg font-semibold text-text-main">
          Profile details
        </h2>
      </div>
      <p className="mt-1 text-sm text-text-muted">
        Update your account information. Role and operator verification are
        managed by administrators.
      </p>

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-accent/30 bg-accent-light p-3 text-sm text-accent">
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <span>{success}</span>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-text-main">
          Name <span className="text-destructive">*</span>
          <input
            required
            value={form.name}
            onChange={set("name")}
            className="mt-1.5 w-full rounded-lg border border-border-subtle bg-background px-3.5 py-2.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
          />
        </label>
        <label className="block text-sm font-medium text-text-main">
          Email (read-only)
          <input
            value={user.email}
            readOnly
            disabled
            className="mt-1.5 w-full rounded-lg border border-border-subtle bg-surface-hover px-3.5 py-2.5 text-sm font-normal text-text-muted"
          />
        </label>
        <label className="block text-sm font-medium text-text-main">
          Phone
          <input
            value={form.phone}
            onChange={set("phone")}
            placeholder="01700000000"
            className="mt-1.5 w-full rounded-lg border border-border-subtle bg-background px-3.5 py-2.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
          />
        </label>
        <label className="block text-sm font-medium text-text-main">
          District
          <input
            value={form.district}
            onChange={set("district")}
            placeholder="e.g. Dhaka"
            className="mt-1.5 w-full rounded-lg border border-border-subtle bg-background px-3.5 py-2.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
          />
        </label>
        <label className="block text-sm font-medium text-text-main sm:col-span-2">
          Address
          <input
            value={form.address}
            onChange={set("address")}
            placeholder="Street address or area"
            className="mt-1.5 w-full rounded-lg border border-border-subtle bg-background px-3.5 py-2.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
          />
        </label>
        {isOperator && (
          <label className="block text-sm font-medium text-text-main sm:col-span-2">
            Farm / Group Name <span className="text-destructive">*</span>
            <input
              required
              value={form.farmName}
              onChange={set("farmName")}
              className="mt-1.5 w-full rounded-lg border border-border-subtle bg-background px-3.5 py-2.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
            />
          </label>
        )}
        <label className="block text-sm font-medium text-text-main sm:col-span-2">
          Profile image URL (optional)
          <input
            type="url"
            value={form.image}
            onChange={set("image")}
            placeholder="https://..."
            className="mt-1.5 w-full rounded-lg border border-border-subtle bg-background px-3.5 py-2.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
          />
          <span className="mt-1 block text-xs font-normal text-text-muted">
            Uses an image URL. No file upload is added.
          </span>
        </label>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Button type="submit" variant="primary" size="md" isLoading={saving}>
          Save Changes
        </Button>
        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={reset}
          disabled={saving}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}

export default function ProfilePage() {
  const { user, isAuthPending, isAuthenticated, refetch } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isAuthPending && !isAuthenticated)
      router.replace("/login?callbackURL=%2Fprofile");
  }, [isAuthPending, isAuthenticated, router]);

  if (isAuthPending || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <span className="text-sm text-text-muted" role="status">
          Loading profile...
        </span>
      </div>
    );
  }

  const isOperator = user.role === "operator";
  const dashboardHref =
    user.role === "admin"
      ? "/admin"
      : user.role === "operator"
        ? "/operator"
        : "/buyer";

  return (
    <div className="min-h-screen bg-background text-text-main">
      <header className="border-b border-border-subtle bg-surface">
        <Container className="flex h-16 items-center justify-between gap-4">
          <Link href="/">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
                <Sprout className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-lg font-semibold tracking-tight text-text-main">
                Krishi<span className="text-accent">Haat</span>
              </span>
            </div>
          </Link>
          <ButtonLink href={dashboardHref} variant="outline" size="sm">
            My Dashboard
          </ButtonLink>
        </Container>
      </header>

      <main className="py-8 sm:py-10">
        <Container className="max-w-3xl space-y-6">
          <div className="rounded-2xl border border-border-subtle bg-surface p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-accent-light text-lg font-semibold text-accent">
                {user.image ? (
                  <Image
                    src={user.image}
                    alt={user.name ? `${user.name} avatar` : "User avatar"}
                    fill
                    unoptimized
                    sizes="64px"
                    className="object-cover"
                  />
                ) : (
                  initials(user.name)
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-2xl font-bold tracking-tight text-text-main">
                  My Profile
                </h1>
                <p className="mt-1 text-sm text-text-muted">{user.email}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge variant="neutral">Role: {user.role}</Badge>
                  {isOperator && (
                    <Badge variant={user.isVerified ? "accent" : "neutral"}>
                      Verified: {user.isVerified ? "yes" : "no"}
                    </Badge>
                  )}
                  {isOperator && (
                    <Badge
                      variant={
                        user.applicationStatus === "rejected"
                          ? "destructive"
                          : user.applicationStatus === "verified"
                            ? "accent"
                            : "neutral"
                      }
                    >
                      Application:{" "}
                      {user.applicationStatus ??
                        (user.isVerified ? "verified" : "pending")}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </div>

          <ProfileForm key={user.id} user={user} onSaved={refetch} />
        </Container>
      </main>
    </div>
  );
}
