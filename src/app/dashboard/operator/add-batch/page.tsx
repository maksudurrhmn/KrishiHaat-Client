"use client";

import { BatchForm } from "@/components/features/dashboard/operator-batch-form";
import { useOperatorAccess } from "@/components/features/dashboard/operator-data";
import { OperatorVerificationBanner } from "@/components/features/dashboard/operator-verification-banner";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export default function OperatorAddBatchPage() {
  const { canMutate } = useOperatorAccess();
  const router = useRouter();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <OperatorVerificationBanner />

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">
          Add New Batch
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Publish a harvest pre-order batch for buyers. Fields marked with * are
          required by the backend.
        </p>
      </div>

      {canMutate ? (
        <div className="rounded-2xl border border-border-subtle bg-surface p-6">
          <BatchForm
            onSuccess={(message) => {
              toast.success(message);
              router.push("/dashboard/operator/my-batches");
            }}
            onCancel={() => router.push("/dashboard/operator/my-batches")}
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-border-subtle bg-surface p-6 text-sm text-text-muted">
          Verification is required to create harvest batches.
        </div>
      )}
    </div>
  );
}
