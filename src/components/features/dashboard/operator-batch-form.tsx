"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui";
import { INPUT_CLASS } from "@/components/features/dashboard/dashboard-shared";
import { apiClient } from "@/lib/api/client";
import { getErrorMessage } from "@/lib/utils";
import type { Batch } from "@/types";
import { AlertCircle, Sprout } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { useOperatorAccess, useOperatorCrops } from "./operator-data";

interface BatchFormState {
  cropId: string;
  title: string;
  description: string;
  imageUrl: string;
  district: string;
  harvestDate: string;
  totalKg: string;
  pricePerKg: string;
  minOrderKg: string;
  deliveryCharge: string;
}

const EMPTY_FORM: BatchFormState = {
  cropId: "",
  title: "",
  description: "",
  imageUrl: "",
  district: "",
  harvestDate: "",
  totalKg: "",
  pricePerKg: "",
  minOrderKg: "1",
  deliveryCharge: "0",
};

function toBatchForm(batch: Batch | null, defaultCropId: string): BatchFormState {
  return batch
    ? {
        cropId: typeof batch.cropId === "string" ? batch.cropId : defaultCropId,
        title: batch.title,
        description: batch.description,
        imageUrl: batch.imageUrl,
        district: batch.district,
        harvestDate: batch.harvestDate.slice(0, 10),
        totalKg: String(batch.totalKg),
        pricePerKg: String(batch.pricePerKg),
        minOrderKg: String(batch.minOrderKg),
        deliveryCharge: String(batch.deliveryCharge),
      }
    : { ...EMPTY_FORM, cropId: defaultCropId };
}

export function BatchForm({
  editingBatch = null,
  onSuccess,
  onCancel,
}: {
  editingBatch?: Batch | null;
  onSuccess: (message: string) => void;
  onCancel: () => void;
}) {
  const { canMutate } = useOperatorAccess();
  const queryClient = useQueryClient();
  const cropsQuery = useOperatorCrops(canMutate);
  const crops = cropsQuery.data ?? [];
  const [form, setForm] = useState<BatchFormState>(() =>
    toBatchForm(editingBatch, crops[0]?._id ?? ""),
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const set =
    (key: keyof BatchFormState) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((current) => ({ ...current, [key]: event.target.value }));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canMutate || submittingRef.current) return;

    const title = form.title.trim();
    const description = form.description.trim();
    const imageUrl = form.imageUrl.trim();
    const district = form.district.trim();
    const totalKg = Number(form.totalKg);
    const pricePerKg = Number(form.pricePerKg);
    const minOrderKg = Number(form.minOrderKg);
    const deliveryCharge = Number(form.deliveryCharge);
    const harvestIso = form.harvestDate
      ? `${form.harvestDate}T00:00:00.000Z`
      : "";

    // ponytail: default to the first crop on create, matching the legacy form.
    const cropId = editingBatch
      ? form.cropId
      : form.cropId || crops[0]?._id || "";

    if (
      !cropId ||
      title.length < 5 ||
      description.length < 20 ||
      !imageUrl ||
      district.length < 2 ||
      !form.harvestDate ||
      Number.isNaN(new Date(harvestIso).getTime()) ||
      new Date(harvestIso).getTime() <= Date.now() ||
      !Number.isInteger(totalKg) ||
      totalKg < 1 ||
      !(pricePerKg > 0) ||
      !Number.isInteger(minOrderKg) ||
      minOrderKg < 1 ||
      minOrderKg > totalKg ||
      !(deliveryCharge >= 0)
    ) {
      setFormError(
        "Complete all fields: future harvest date, whole-number quantities, minimum order ≤ total quantity, positive price per kg, and non-negative delivery charge.",
      );
      return;
    }

    const payload = {
      cropId,
      title,
      description,
      imageUrl,
      district,
      harvestDate: harvestIso,
      totalKg,
      pricePerKg,
      minOrderKg,
      deliveryCharge,
    };

    submittingRef.current = true;
    setIsSubmitting(true);
    setFormError(null);

    try {
      if (editingBatch) {
        // Only send changed fields: the backend requires harvestDate to be in
        // the future whenever it is included, even on an existing batch.
        const changes = Object.fromEntries(
          Object.entries(payload).filter(
            ([key, value]) =>
              String(value) !== String(editingBatch[key as keyof Batch] ?? ""),
          ),
        );

        if (Object.keys(changes).length === 0) {
          setFormError("No changes to save.");
          return;
        }

        await apiClient.patch<Batch>(
          `/api/batches/${editingBatch._id}`,
          changes,
          { authenticated: true },
        );
        onSuccess("Harvest batch updated.");
      } else {
        await apiClient.post<Batch>("/api/batches", payload, {
          authenticated: true,
        });
        onSuccess("Harvest batch published.");
      }

      await queryClient.invalidateQueries({ queryKey: ["operator", "batches"] });
    } catch (error) {
      setFormError(getErrorMessage(error));
      void queryClient.invalidateQueries({ queryKey: ["operator", "batches"] });
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {cropsQuery.error && (
        <div className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{getErrorMessage(cropsQuery.error)}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void cropsQuery.refetch()}
          >
            Retry
          </Button>
        </div>
      )}

      {formError && (
        <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block text-sm font-medium text-text-main">
          Crop <span className="text-destructive">*</span>
          <select
            required
            disabled={Boolean(editingBatch) || cropsQuery.isLoading}
            value={form.cropId}
            onChange={set("cropId")}
            className={INPUT_CLASS}
          >
            <option value="">Select an active crop</option>
            {crops.map((crop) => (
              <option key={crop._id} value={crop._id}>
                {crop.name} ({crop.category})
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-medium text-text-main">
          Title <span className="text-destructive">*</span>
          <input
            type="text"
            required
            minLength={5}
            maxLength={150}
            value={form.title}
            onChange={set("title")}
            placeholder="Fresh harvest from our farm"
            className={INPUT_CLASS}
          />
        </label>

        <label className="block text-sm font-medium text-text-main">
          Description <span className="text-destructive">*</span>
          <textarea
            required
            minLength={20}
            maxLength={1500}
            rows={3}
            value={form.description}
            onChange={set("description")}
            placeholder="Describe the harvest, quality, and packaging"
            className={INPUT_CLASS}
          />
        </label>

        <label className="block text-sm font-medium text-text-main">
          Image URL <span className="text-destructive">*</span>
          <input
            type="url"
            required
            value={form.imageUrl}
            onChange={set("imageUrl")}
            placeholder="https://example.com/harvest.jpg"
            className={INPUT_CLASS}
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-text-main">
            District <span className="text-destructive">*</span>
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={form.district}
              onChange={set("district")}
              placeholder="e.g. Dhaka"
              className={INPUT_CLASS}
            />
          </label>

          <label className="block text-sm font-medium text-text-main">
            Harvest Date <span className="text-destructive">*</span>
            <input
              type="date"
              required
              value={form.harvestDate}
              onChange={set("harvestDate")}
              className={INPUT_CLASS}
            />
          </label>

          <label className="block text-sm font-medium text-text-main">
            Total Quantity (kg) <span className="text-destructive">*</span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              required
              value={form.totalKg}
              onChange={set("totalKg")}
              className={INPUT_CLASS}
            />
          </label>

          <label className="block text-sm font-medium text-text-main">
            Price per kg (BDT) <span className="text-destructive">*</span>
            <input
              type="number"
              inputMode="decimal"
              min={1}
              step="0.01"
              required
              value={form.pricePerKg}
              onChange={set("pricePerKg")}
              className={INPUT_CLASS}
            />
          </label>

          <label className="block text-sm font-medium text-text-main">
            Minimum Order (kg) <span className="text-destructive">*</span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              required
              value={form.minOrderKg}
              onChange={set("minOrderKg")}
              className={INPUT_CLASS}
            />
          </label>

          <label className="block text-sm font-medium text-text-main">
            Delivery Charge / kg (BDT){" "}
            <span className="text-destructive">*</span>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              required
              value={form.deliveryCharge}
              onChange={set("deliveryCharge")}
              className={INPUT_CLASS}
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border-subtle pt-4">
          <Button type="button" variant="outline" size="md" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={!canMutate || cropsQuery.isLoading}
            isLoading={isSubmitting}
            leftIcon={<Sprout className="h-4 w-4" aria-hidden="true" />}
          >
            {editingBatch ? "Save Changes" : "Publish Batch"}
          </Button>
        </div>
      </form>
    </div>
  );
}
