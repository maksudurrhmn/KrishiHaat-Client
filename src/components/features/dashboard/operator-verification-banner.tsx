"use client";

import { useOperatorAccess } from "./operator-data";
import { Ban, Clock } from "lucide-react";

export function OperatorVerificationBanner() {
  const { isRejectedOperator, isVerifiedOperator } = useOperatorAccess();

  if (isVerifiedOperator) return null;

  return isRejectedOperator ? (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
    >
      <Ban className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <p>
        <span className="font-semibold">Operator Application Rejected:</span> An
        administrator rejected your application, so verified operator features
        are unavailable. You cannot create, edit, or delete batches or update
        order statuses. Your existing batches and orders remain visible. Contact
        an administrator if you believe this was a mistake.
      </p>
    </div>
  ) : (
    <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
      <Clock
        className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
        aria-hidden="true"
      />
      <p>
        <span className="font-semibold">Account Pending Verification:</span> An
        administrator must verify your farm before you can publish or edit
        batches and update order statuses. Your existing batches and orders
        remain visible.
      </p>
    </div>
  );
}
