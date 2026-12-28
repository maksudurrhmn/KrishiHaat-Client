"use client";

import {
  useOperatorAccess,
  useOperatorBatches,
  useOperatorOrders,
} from "@/components/features/dashboard/operator-data";
import { OperatorVerificationBanner } from "@/components/features/dashboard/operator-verification-banner";
import { Badge, Button, ButtonLink } from "@/components/ui";
import { getErrorMessage } from "@/lib/utils";
import { AlertCircle, Plus, Sprout } from "lucide-react";

export default function OperatorOverviewPage() {
  const { user, isOperator, isVerifiedOperator, isRejectedOperator } =
    useOperatorAccess();
  const batchesQuery = useOperatorBatches(isOperator);
  const ordersQuery = useOperatorOrders(isOperator);

  const batches = batchesQuery.data ?? [];
  const orders = ordersQuery.data ?? [];
  const openBatches = batches.filter((batch) => batch.status === "open");
  const paidOrders = orders.filter((order) => order.paymentStatus === "paid");
  const pendingOrders = paidOrders.filter(
    (order) => order.status === "confirmed" || order.status === "dispatched",
  );

  const stats = [
    { label: "Harvest Batches", value: batches.length },
    { label: "Open Batches", value: openBatches.length },
    { label: "Paid Orders", value: paidOrders.length },
    { label: "To Fulfill", value: pendingOrders.length },
  ];

  const queryError = batchesQuery.error ?? ordersQuery.error;

  return (
    <div className="space-y-6">
      <OperatorVerificationBanner />

      <div className="rounded-2xl border border-border-subtle bg-surface p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge variant="outline">Farm Operator</Badge>
              <Badge variant={isVerifiedOperator ? "accent" : "destructive"}>
                {isVerifiedOperator
                  ? "Verified Operator"
                  : isRejectedOperator
                    ? "Application Rejected"
                    : "Pending Verification"}
              </Badge>
              {user?.applicationStatus && (
                <Badge
                  variant={
                    user.applicationStatus === "rejected"
                      ? "destructive"
                      : user.applicationStatus === "verified"
                        ? "accent"
                        : "neutral"
                  }
                >
                  Application: {user.applicationStatus}
                </Badge>
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-text-main">
              {user?.farmName || "Farm Dashboard"}
            </h1>
            <p className="mt-1 text-sm text-text-muted">
              Manage your harvest batches and fulfill incoming pre-orders.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start">
            {isVerifiedOperator && (
              <ButtonLink
                href="/dashboard/operator/add-batch"
                variant="primary"
                size="md"
                leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              >
                Add Batch
              </ButtonLink>
            )}
            <ButtonLink
              href="/harvests"
              variant="outline"
              size="md"
              leftIcon={<Sprout className="h-4 w-4" aria-hidden="true" />}
            >
              View Marketplace
            </ButtonLink>
          </div>
        </div>
      </div>

      {batchesQuery.isLoading || ordersQuery.isLoading ? (
        <p
          className="rounded-2xl border border-border-subtle bg-surface py-12 text-center text-sm text-text-muted"
          role="status"
        >
          Loading your overview...
        </p>
      ) : queryError ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-6 text-center text-sm text-destructive">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
          <p>{getErrorMessage(queryError)}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (batchesQuery.error) void batchesQuery.refetch();
              if (ordersQuery.error) void ordersQuery.refetch();
            }}
          >
            Retry
          </Button>
        </div>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-border-subtle bg-surface p-5"
              >
                <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
                  {stat.label}
                </p>
                <p className="mt-2 text-3xl font-bold text-primary">
                  {stat.value}
                </p>
              </div>
            ))}
          </section>

          <section className="rounded-xl border border-border-subtle bg-surface p-6">
            <h2 className="text-base font-semibold">Farm Profile</h2>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-text-muted">Farm Name</dt>
                <dd className="font-medium">
                  {user?.farmName || "Not specified"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">District</dt>
                <dd className="font-medium">
                  {user?.district || "Not specified"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Phone</dt>
                <dd className="font-medium">{user?.phone || "Not provided"}</dd>
              </div>
            </dl>
          </section>

          {batches.length === 0 && (
            <div className="rounded-xl border border-border-subtle bg-surface py-10 text-center text-sm text-text-muted">
              No harvest batches yet.{" "}
              {isVerifiedOperator && (
                <ButtonLink
                  href="/dashboard/operator/add-batch"
                  variant="ghost"
                  size="sm"
                  leftIcon={<Sprout className="h-4 w-4" aria-hidden="true" />}
                >
                  Create your first batch
                </ButtonLink>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
