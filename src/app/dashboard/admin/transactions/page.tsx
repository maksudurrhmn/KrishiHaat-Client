"use client";

import { ButtonLink } from "@/components/ui";
import { CreditCard } from "lucide-react";

export default function AdminTransactionsPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">
          Payment Transactions
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Payment ledger across all buyers and operators.
        </p>
      </div>

      <div className="rounded-2xl border border-border-subtle bg-surface p-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-accent-light text-accent">
          <CreditCard className="h-6 w-6" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-lg font-semibold text-text-main">
          Payment ledger unavailable
        </h2>
        <p className="mt-2 text-sm text-text-muted">
          The backend admin transaction endpoint is not yet implemented. No
          payment records are shown here to avoid displaying incomplete or
          fabricated data. Aggregated revenue and payment counts are available
          on the Overview page.
        </p>
        <ButtonLink
          href="/dashboard/admin"
          variant="outline"
          size="sm"
          className="mt-5"
        >
          View Overview
        </ButtonLink>
      </div>
    </div>
  );
}
