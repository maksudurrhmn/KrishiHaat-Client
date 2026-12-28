"use client";

import { getErrorMessage } from "./admin-data";
import { Badge, Button } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import type { PendingOperator } from "@/types";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

export function OperatorListFeedback({
  isLoading,
  error,
  isEmpty,
  emptyMessage,
  onRetry,
}: {
  isLoading: boolean;
  error: unknown;
  isEmpty: boolean;
  emptyMessage: string;
  onRetry: () => void;
}) {
  if (isLoading) {
    return (
      <p className="py-10 text-center text-sm text-text-muted">
        Loading operators...
      </p>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-sm text-destructive">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
        <p>{getErrorMessage(error)}</p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          Retry
        </Button>
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="rounded-xl border border-border-subtle bg-surface py-12 text-center text-sm text-text-muted">
        {emptyMessage}
      </div>
    );
  }

  return null;
}

export function OperatorApplicationCard({
  operator,
  actionId,
  isRejected,
  onVerify,
  onReject,
}: {
  operator: PendingOperator;
  actionId: string | null;
  isRejected: boolean;
  onVerify: () => void;
  onReject: () => void;
}) {
  return (
    <article className="rounded-xl border border-border-subtle bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">{operator.name}</h3>
          <p className="text-xs text-text-muted">{operator.email}</p>
        </div>
        <Badge variant="destructive">
          {isRejected ? "Rejected" : "Pending"}
        </Badge>
      </div>
      <dl className="mt-4 grid gap-2 rounded-lg bg-background p-3 text-xs sm:grid-cols-2">
        <div>
          <dt className="text-text-muted">Farm / Group</dt>
          <dd className="font-medium">{operator.farmName || "—"}</dd>
        </div>
        <div>
          <dt className="text-text-muted">Phone</dt>
          <dd className="font-medium">{operator.phone || "—"}</dd>
        </div>
        <div>
          <dt className="text-text-muted">District</dt>
          <dd className="font-medium">{operator.district || "—"}</dd>
        </div>
        <div>
          <dt className="text-text-muted">Registered</dt>
          <dd className="font-medium">
            {operator.createdAt ? formatDate(operator.createdAt) : "—"}
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-text-muted">Address</dt>
          <dd className="font-medium">{operator.address || "—"}</dd>
        </div>
      </dl>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          variant="primary"
          size="sm"
          isLoading={actionId === operator._id}
          onClick={onVerify}
          leftIcon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
        >
          {isRejected ? "Reinstate" : "Approve"}
        </Button>
        <Button
          variant="destructive"
          size="sm"
          disabled={isRejected}
          isLoading={actionId === operator._id}
          onClick={onReject}
          leftIcon={<X className="h-4 w-4" aria-hidden="true" />}
        >
          Reject
        </Button>
      </div>
    </article>
  );
}
