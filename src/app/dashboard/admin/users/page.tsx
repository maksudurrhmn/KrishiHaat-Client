"use client";

import {
  useAdminOperatorActions,
  useAdminPendingOperators,
  useAdminRejectedOperators,
} from "@/components/features/dashboard/admin-data";
import {
  OperatorApplicationCard,
  OperatorListFeedback,
} from "@/components/features/dashboard/admin-operator-cards";
import { Button } from "@/components/ui";
import { AlertCircle, RefreshCw } from "lucide-react";
import { useState } from "react";

type OperatorTab = "pending" | "rejected";

export default function AdminUsersPage() {
  const [operatorTab, setOperatorTab] = useState<OperatorTab>("pending");
  const pendingQuery = useAdminPendingOperators();
  const rejectedQuery = useAdminRejectedOperators();
  const { actionId, handleAction } = useAdminOperatorActions();

  const pending = pendingQuery.data ?? [];
  const rejected = rejectedQuery.data ?? [];
  const isRejectedTab = operatorTab === "rejected";
  const activeQuery = isRejectedTab ? rejectedQuery : pendingQuery;
  const operators = isRejectedTab ? rejected : pending;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">
          User Management
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Review pending applications and reinstate previously rejected
          operators.
        </p>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-border-subtle bg-surface p-4 text-sm text-text-muted">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
        <p>
          <span className="font-semibold text-text-main">
            Full user directory unavailable:
          </span>{" "}
          the backend currently exposes only pending and rejected operator
          applications. Buyers and verified operators cannot be listed here yet.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Operator application status"
        className="flex flex-wrap gap-2 border-b border-border-subtle pb-3"
      >
        {(
          [
            ["pending", `Pending Applications (${pending.length})`],
            ["rejected", `Rejected Applications (${rejected.length})`],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={operatorTab === tab}
            aria-controls={`panel-operators-${tab}`}
            onClick={() => setOperatorTab(tab)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              operatorTab === tab
                ? "bg-primary text-primary-foreground"
                : "text-text-muted hover:bg-surface-hover hover:text-text-main"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        id={`panel-operators-${operatorTab}`}
        role="tabpanel"
        className="space-y-4"
      >
        <div className="flex justify-end">
          <Button
            variant="outline"
            size="sm"
            isLoading={activeQuery.isFetching}
            onClick={() => void activeQuery.refetch()}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            Refresh
          </Button>
        </div>
        <OperatorListFeedback
          isLoading={activeQuery.isLoading}
          error={activeQuery.error}
          isEmpty={operators.length === 0}
          emptyMessage={
            isRejectedTab
              ? "No rejected operator applications."
              : "No pending operator applications."
          }
          onRetry={() => void activeQuery.refetch()}
        />
        {operators.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            {operators.map((operator) => (
              <OperatorApplicationCard
                key={operator._id}
                operator={operator}
                actionId={actionId}
                isRejected={isRejectedTab}
                onVerify={() => void handleAction(operator, "verify")}
                onReject={() => void handleAction(operator, "reject")}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
