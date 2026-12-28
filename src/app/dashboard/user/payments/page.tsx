import { ButtonLink } from "@/components/ui";
import { AlertCircle } from "lucide-react";

export default function UserPaymentsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">
          Payment History
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Individual payment records are not available yet.
        </p>
      </div>

      <div className="rounded-2xl border border-border-subtle bg-surface p-8 text-center">
        <AlertCircle
          className="mx-auto h-6 w-6 text-text-muted"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm font-medium text-text-main">
          Payment ledger unavailable
        </p>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-text-muted">
          The current API returns order-level payment status only (unpaid, paid,
          refund_pending), not individual payment records with amounts, payment
          dates, or Stripe session details. To avoid mixing order data with a
          payment ledger, no payment history records are shown here yet.
        </p>
        <ButtonLink
          href="/dashboard/user/orders"
          variant="outline"
          size="sm"
          className="mt-5"
        >
          View Order Payment Status
        </ButtonLink>
      </div>
    </div>
  );
}
