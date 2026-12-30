"use client";

import {
  useAdminOperatorActions,
  useAdminPendingOperators,
  useAdminRejectedOperators,
  useAdminUsers,
} from "@/components/features/dashboard/admin-data";
import {
  OperatorApplicationCard,
  OperatorListFeedback,
} from "@/components/features/dashboard/admin-operator-cards";
import { ROLE_LABELS } from "@/components/features/dashboard/dashboard-nav";
import {
  ConfirmDialog,
  EmptyBlock,
  ErrorBlock,
  LoadingBlock,
} from "@/components/features/dashboard/dashboard-ui";
import { Badge, Button } from "@/components/ui";
import { formatDate, getErrorMessage } from "@/lib/utils";
import type { BadgeVariant } from "@/components/ui/badge";
import type { AdminUser, PendingOperator, UserRole } from "@/types";
import { RefreshCw, Search } from "lucide-react";
import { useMemo, useState } from "react";

type PageTab = "users" | "applications";
type OperatorTab = "pending" | "rejected";
type RoleFilter = "all" | UserRole;

function operatorVerificationBadge(user: AdminUser): {
  label: string;
  variant: BadgeVariant;
} {
  if (user.isVerified && user.applicationStatus !== "rejected") {
    return { label: "Verified", variant: "accent" };
  }
  if (user.applicationStatus === "rejected") {
    return { label: "Rejected", variant: "destructive" };
  }
  return { label: "Pending", variant: "neutral" };
}

export default function AdminUsersPage() {
  const [pageTab, setPageTab] = useState<PageTab>("users");
  const [operatorTab, setOperatorTab] = useState<OperatorTab>("pending");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [operatorToReject, setOperatorToReject] = useState<PendingOperator | null>(null);

  const usersQuery = useAdminUsers();
  const pendingQuery = useAdminPendingOperators();
  const rejectedQuery = useAdminRejectedOperators();
  const { actionId, handleAction } = useAdminOperatorActions();

  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);
  const pending = pendingQuery.data ?? [];
  const rejected = rejectedQuery.data ?? [];

  const visibleUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((user) => {
      if (roleFilter !== "all" && user.role !== roleFilter) return false;
      if (!query) return true;

      return [user.name, user.email, user.farmName, user.phone, user.district]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [users, search, roleFilter]);

  const isRejectedTab = operatorTab === "rejected";
  const activeOperatorQuery = isRejectedTab ? rejectedQuery : pendingQuery;
  const operators = isRejectedTab ? rejected : pending;

  const handleRefresh = () => {
    if (pageTab === "users") {
      void usersQuery.refetch();
    } else {
      void pendingQuery.refetch();
      void rejectedQuery.refetch();
    }
  };

  const isRefreshing =
    pageTab === "users"
      ? usersQuery.isFetching
      : pendingQuery.isFetching || rejectedQuery.isFetching;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-main">
            User Management
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Browse all registered users and manage operator verification.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          isLoading={isRefreshing}
          onClick={handleRefresh}
          leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
        >
          Refresh
        </Button>
      </div>

      <div
        role="tablist"
        aria-label="User management sections"
        className="flex flex-wrap gap-2 border-b border-border-subtle pb-3"
      >
        {(
          [
            ["users", `All Users${usersQuery.data ? ` (${users.length})` : ""}`],
            ["applications", `Operator Applications (${pending.length})`],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={pageTab === tab}
            aria-controls={`panel-${tab}`}
            onClick={() => setPageTab(tab)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              pageTab === tab
                ? "bg-primary text-primary-foreground"
                : "text-text-muted hover:bg-surface-hover hover:text-text-main"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {pageTab === "users" ? (
        <div id="panel-users" role="tabpanel" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="flex-1 text-sm font-medium text-text-main">
              <span className="sr-only">Search users</span>
              <span className="relative block">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name, email, farm, phone, or district"
                  className="w-full rounded-lg border border-border-subtle bg-surface py-2.5 pl-9 pr-3.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
                />
              </span>
            </label>
            <label className="text-sm font-medium text-text-main">
              <span className="sr-only">Filter by role</span>
              <select
                value={roleFilter}
                onChange={(event) =>
                  setRoleFilter(event.target.value as RoleFilter)
                }
                className="w-full rounded-lg border border-border-subtle bg-surface px-3.5 py-2.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary sm:w-48"
              >
                <option value="all">All roles</option>
                <option value="user">Buyer</option>
                <option value="operator">Operator</option>
                <option value="admin">Admin</option>
              </select>
            </label>
          </div>

          {usersQuery.isLoading ? (
            <LoadingBlock label="Loading users..." />
          ) : usersQuery.error ? (
            <ErrorBlock
              message={getErrorMessage(usersQuery.error)}
              onRetry={() => void usersQuery.refetch()}
            />
          ) : users.length === 0 ? (
            <EmptyBlock
              title="No registered users yet"
              description="Registered buyers, operators, and admins will appear here."
            />
          ) : visibleUsers.length === 0 ? (
            <EmptyBlock
              title="No users match your search"
              description="Try a different search term or role filter."
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setRoleFilter("all");
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border-subtle bg-surface">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border-subtle text-xs uppercase tracking-wider text-text-muted">
                    <th className="p-4 font-medium">Name</th>
                    <th className="p-4 font-medium">Email</th>
                    <th className="p-4 font-medium">Role</th>
                    <th className="p-4 font-medium">Registered</th>
                    <th className="p-4 font-medium">Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {visibleUsers.map((user) => {
                    const verification =
                      user.role === "operator"
                        ? operatorVerificationBadge(user)
                        : null;
                    return (
                      <tr key={user._id} className="hover:bg-background/60">
                        <td className="p-4">
                          <p className="font-medium text-text-main">{user.name}</p>
                          {user.role === "operator" && user.farmName ? (
                            <p className="text-xs text-text-muted">
                              {user.farmName}
                            </p>
                          ) : null}
                        </td>
                        <td className="p-4 text-text-muted">{user.email}</td>
                        <td className="p-4">
                          <Badge
                            variant={
                              user.role === "admin"
                                ? "primary"
                                : user.role === "operator"
                                  ? "accent"
                                  : "neutral"
                            }
                          >
                            {ROLE_LABELS[user.role] ?? user.role}
                          </Badge>
                        </td>
                        <td className="p-4 text-xs text-text-muted">
                          {user.createdAt ? formatDate(user.createdAt) : "—"}
                        </td>
                        <td className="p-4">
                          {verification ? (
                            <Badge variant={verification.variant}>
                              {verification.label}
                            </Badge>
                          ) : (
                            <span className="text-xs text-text-muted">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div id="panel-applications" role="tabpanel" className="space-y-4">
          <div
            role="tablist"
            aria-label="Operator application status"
            className="flex flex-wrap gap-2 border-b border-border-subtle pb-3"
          >
            {(
              [
                ["pending", `Pending (${pending.length})`],
                ["rejected", `Rejected (${rejected.length})`],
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
                    ? "bg-accent-light text-primary"
                    : "text-text-muted hover:bg-surface-hover hover:text-text-main"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div id={`panel-operators-${operatorTab}`} role="tabpanel">
            <OperatorListFeedback
              isLoading={activeOperatorQuery.isLoading}
              error={activeOperatorQuery.error}
              isEmpty={operators.length === 0}
              emptyMessage={
                isRejectedTab
                  ? "No rejected operator applications."
                  : "No pending operator applications."
              }
              onRetry={() => void activeOperatorQuery.refetch()}
            />
            {operators.length > 0 && (
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {operators.map((operator) => (
                  <OperatorApplicationCard
                    key={operator._id}
                    operator={operator}
                    actionId={actionId}
                    isRejected={isRejectedTab}
                    onVerify={() => void handleAction(operator, "verify")}
                    onReject={() => setOperatorToReject(operator)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {operatorToReject && (
        <ConfirmDialog
          title="Reject operator application?"
          description={
            <>
              You are about to reject the operator application from{" "}
              <span className="font-semibold text-text-main">
                {operatorToReject.name}
              </span>
              . This will mark the application as rejected.
            </>
          }
          confirmLabel="Confirm Rejection"
          cancelLabel="Cancel"
          variant="destructive"
          isLoading={actionId === operatorToReject._id}
          onCancel={() => setOperatorToReject(null)}
          onConfirm={() => {
            void handleAction(operatorToReject, "reject").then((succeeded) => {
              if (succeeded) setOperatorToReject(null);
            });
          }}
        />
      )}
    </div>
  );
}
