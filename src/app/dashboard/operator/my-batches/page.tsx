"use client";

import { useQueryClient } from "@tanstack/react-query";
import { BatchForm } from "@/components/features/dashboard/operator-batch-form";
import {
  canDeleteBatch,
  useOperatorAccess,
  useOperatorBatches,
  useOperatorOrders,
} from "@/components/features/dashboard/operator-data";
import { OperatorVerificationBanner } from "@/components/features/dashboard/operator-verification-banner";
import {
  BatchStatusBadge,
  ConfirmDialog,
} from "@/components/features/dashboard/dashboard-ui";
import { Button, ButtonLink } from "@/components/ui";
import { apiClient } from "@/lib/api/client";
import {
  formatCurrency,
  formatDate,
  formatWeight,
  getErrorMessage,
} from "@/lib/utils";
import type { Batch } from "@/types";
import {
  AlertCircle,
  CheckCircle2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { useRef, useState } from "react";

export default function OperatorMyBatchesPage() {
  const { isOperator, canMutate } = useOperatorAccess();
  const queryClient = useQueryClient();
  const batchesQuery = useOperatorBatches(isOperator);
  const ordersQuery = useOperatorOrders(isOperator);
  const batches = batchesQuery.data ?? [];
  const orders = ordersQuery.data ?? [];

  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
  const [batchToDelete, setBatchToDelete] = useState<Batch | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [statusBatchId, setStatusBatchId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const handleDeleteBatch = async () => {
    if (
      !batchToDelete ||
      !canDeleteBatch(batchToDelete, orders, canMutate) ||
      submittingRef.current
    ) {
      return;
    }
    const batch = batchToDelete;

    submittingRef.current = true;
    setIsDeleting(true);
    setActionError(null);
    setSuccessMessage(null);

    try {
      await apiClient.delete(`/api/batches/${batch._id}`, {
        authenticated: true,
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["operator", "batches"] }),
        queryClient.invalidateQueries({ queryKey: ["batch", batch._id] }),
      ]);
      setBatchToDelete(null);
      setSuccessMessage(`Batch "${batch.title}" deleted.`);
    } catch (error) {
      setBatchToDelete(null);
      setActionError(getErrorMessage(error));
      void batchesQuery.refetch();
    } finally {
      submittingRef.current = false;
      setIsDeleting(false);
    }
  };

  const handleStatusChange = async (
    batch: Batch,
    nextStatus: "open" | "closed",
  ) => {
    const eligible =
      (nextStatus === "closed" && batch.status === "open") ||
      (nextStatus === "open" && batch.status === "closed");
    if (!canMutate || !eligible || submittingRef.current) return;

    submittingRef.current = true;
    setStatusBatchId(batch._id);
    setActionError(null);
    setSuccessMessage(null);

    try {
      await apiClient.patch<Batch>(
        `/api/batches/${batch._id}/status`,
        { status: nextStatus },
        { authenticated: true },
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["operator", "batches"] }),
        queryClient.invalidateQueries({ queryKey: ["batch", batch._id] }),
      ]);
      setSuccessMessage(
        nextStatus === "open"
          ? `"${batch.title}" is open and accepting new orders.`
          : `"${batch.title}" deactivated (closed to new orders).`,
      );
    } catch (error) {
      setActionError(getErrorMessage(error));
      void batchesQuery.refetch();
    } finally {
      submittingRef.current = false;
      setStatusBatchId(null);
    }
  };

  return (
    <div className="space-y-6">
      <OperatorVerificationBanner />

      {(actionError || successMessage) && (
        <div
          role={actionError ? "alert" : "status"}
          className={`flex items-start gap-2 rounded-xl border p-4 text-sm ${
            actionError
              ? "border-destructive/30 bg-destructive/10 text-destructive"
              : "border-accent/30 bg-accent-light text-accent"
          }`}
        >
          {actionError ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span className="flex-1">{actionError ?? successMessage}</span>
          <button
            type="button"
            onClick={() => {
              setActionError(null);
              setSuccessMessage(null);
            }}
            aria-label="Dismiss message"
            className="shrink-0"
          >
            <X className="h-4 w-4 cursor-pointer" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-main">
            My Batches
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Create and manage your harvest pre-order batches.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            isLoading={batchesQuery.isFetching}
            onClick={() => void batchesQuery.refetch()}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            Refresh
          </Button>
          {canMutate ? (
            <ButtonLink
              href="/dashboard/operator/add-batch"
              variant="primary"
              size="sm"
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            >
              New Batch
            </ButtonLink>
          ) : (
            <Button variant="primary" size="sm" disabled>
              New Batch
            </Button>
          )}
        </div>
      </div>

      {batchesQuery.isLoading ? (
        <p
          className="py-10 text-center text-sm text-text-muted"
          role="status"
        >
          Loading batches...
        </p>
      ) : batchesQuery.error ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-sm text-destructive">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
          <p>{getErrorMessage(batchesQuery.error)}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void batchesQuery.refetch()}
          >
            Retry
          </Button>
        </div>
      ) : batches.length === 0 ? (
        <div className="rounded-xl border border-border-subtle bg-surface py-12 text-center text-sm text-text-muted">
          No harvest batches yet.{" "}
          {canMutate ? "Create your first batch to get started." : ""}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {batches.map((batch) => (
            <article
              key={batch._id}
              className="flex flex-col rounded-xl border border-border-subtle bg-surface p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                    {batch.cropName} · {batch.district}
                  </p>
                  <h2 className="mt-1 text-base font-semibold">
                    <ButtonLink
                      href={`/dashboard/operator/my-batches/${batch._id}`}
                      variant="ghost"
                      size="sm"
                      className="h-auto p-0 text-left text-base font-semibold text-text-main hover:underline"
                    >
                      {batch.title}
                    </ButtonLink>
                  </h2>
                </div>
                <BatchStatusBadge status={batch.status} />
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-background p-3 text-xs">
                <div>
                  <dt className="text-text-muted">Price / kg</dt>
                  <dd className="font-semibold text-text-main">
                    {formatCurrency(batch.pricePerKg)}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted">Available / Total</dt>
                  <dd className="font-semibold text-text-main">
                    {formatWeight(batch.availableKg)} /{" "}
                    {formatWeight(batch.totalKg)}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted">Min order</dt>
                  <dd className="font-semibold text-text-main">
                    {batch.minOrderKg} kg
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted">Delivery charge / kg</dt>
                  <dd className="font-semibold text-text-main">
                    {formatCurrency(batch.deliveryCharge)}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted">Harvest date</dt>
                  <dd className="font-semibold text-text-main">
                    {formatDate(batch.harvestDate)}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 flex flex-wrap gap-2">
                <ButtonLink
                  href={`/dashboard/operator/my-batches/${batch._id}`}
                  variant="outline"
                  size="sm"
                >
                  Details
                </ButtonLink>
                {canMutate && batch.status === "open" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingBatch(batch);
                      setActionError(null);
                      setSuccessMessage(null);
                    }}
                    leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    Edit
                  </Button>
                )}
                {canMutate && batch.status === "open" && (
                  <Button
                    variant="secondary"
                    size="sm"
                    isLoading={statusBatchId === batch._id}
                    onClick={() => void handleStatusChange(batch, "closed")}
                  >
                    Deactivate
                  </Button>
                )}
                {canMutate && batch.status === "closed" && (
                  <Button
                    variant="primary"
                    size="sm"
                    isLoading={statusBatchId === batch._id}
                    onClick={() => void handleStatusChange(batch, "open")}
                  >
                    Activate
                  </Button>
                )}
                {canDeleteBatch(batch, orders, canMutate) && (
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={statusBatchId !== null}
                    onClick={() => {
                      setActionError(null);
                      setSuccessMessage(null);
                      setBatchToDelete(batch);
                    }}
                    leftIcon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    Delete
                  </Button>
                )}
                {!canMutate ? (
                  <p className="self-center text-xs text-text-muted">
                    Verification required.
                  </p>
                ) : batch.status !== "open" && batch.status !== "closed" ? (
                  <p className="self-center text-xs text-text-muted">
                    Only open batches can be edited.
                  </p>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}

      {editingBatch && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-batch-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border-subtle bg-surface p-6 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="edit-batch-title"
                  className="text-xl font-bold text-text-main"
                >
                  Edit Harvest Batch
                </h2>
                <p className="mt-1 text-sm text-text-muted">
                  Fields marked with * are required by the backend.
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setEditingBatch(null)}
                aria-label="Close batch form"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
            <div className="mt-5">
              <BatchForm
                editingBatch={editingBatch}
                onSuccess={(message) => {
                  setEditingBatch(null);
                  setSuccessMessage(message);
                }}
                onCancel={() => setEditingBatch(null)}
              />
            </div>
          </div>
        </div>
      )}

      {batchToDelete && (
        <ConfirmDialog
          title={`Delete "${batchToDelete.title}"?`}
          description={
            <>
              You are about to permanently delete the harvest batch{" "}
              <span className="font-semibold text-text-main">
                {batchToDelete.title}
              </span>{" "}
              ({batchToDelete.cropName} · {batchToDelete.district}). This action
              cannot be undone. Deactivate the batch instead if you only want to
              stop new orders.
            </>
          }
          confirmLabel="Delete batch"
          isLoading={isDeleting}
          onConfirm={() => void handleDeleteBatch()}
          onCancel={() => setBatchToDelete(null)}
        />
      )}
    </div>
  );
}
