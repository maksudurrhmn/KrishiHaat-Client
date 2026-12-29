"use client";

import { useAdminCrops } from "@/components/features/dashboard/admin-data";
import { INPUT_CLASS } from "@/components/features/dashboard/dashboard-shared";
import { ConfirmDialog } from "@/components/features/dashboard/dashboard-ui";
import { Badge, Button } from "@/components/ui";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { CROP_CATEGORIES } from "@/lib/constants";
import { getErrorMessage } from "@/lib/utils";
import type { Crop, CropCategory } from "@/types";
import {
  AlertCircle,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import Image from "next/image";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

interface CropFormState {
  name: string;
  category: CropCategory;
  imageUrl: string;
  season: string;
  description: string;
}

const EMPTY_CROP_FORM: CropFormState = {
  name: "",
  category: "Vegetable",
  imageUrl: "",
  season: "",
  description: "",
};

export default function AdminCropsPage() {
  const queryClient = useQueryClient();
  const cropsQuery = useAdminCrops();
  const crops = cropsQuery.data ?? [];

  const [cropActionId, setCropActionId] = useState<string | null>(null);
  const [cropToDelete, setCropToDelete] = useState<Crop | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCrop, setEditingCrop] = useState<Crop | null>(null);
  const [cropForm, setCropForm] = useState<CropFormState>(EMPTY_CROP_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmittingCrop, setIsSubmittingCrop] = useState(false);
  const submittingRef = useRef(false);

  const refreshAfterMutation = async () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin", "crops"] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "analytics"] }),
    ]);

  const openCreateForm = () => {
    setEditingCrop(null);
    setCropForm(EMPTY_CROP_FORM);
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditForm = (crop: Crop) => {
    setEditingCrop(crop);
    setCropForm({
      name: crop.name,
      category: crop.category,
      imageUrl: crop.imageUrl,
      season: crop.season,
      description: crop.description,
    });
    setFormError(null);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingCrop(null);
    setFormError(null);
  };

  const handleCropSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submittingRef.current) return;

    const payload = {
      name: cropForm.name.trim(),
      category: cropForm.category,
      imageUrl: cropForm.imageUrl.trim(),
      season: cropForm.season.trim(),
      description: cropForm.description.trim(),
    };

    if (
      payload.name.length < 2 ||
      payload.season.length < 2 ||
      payload.description.length < 10 ||
      !payload.imageUrl
    ) {
      setFormError(
        "Enter a name (2+ chars), season (2+ chars), image URL, and description (10+ chars).",
      );
      return;
    }

    submittingRef.current = true;
    setIsSubmittingCrop(true);
    setFormError(null);

    try {
      if (editingCrop) {
        await apiClient.patch<Crop>(`/api/crops/${editingCrop._id}`, payload, {
          authenticated: true,
        });
        toast.success("Crop updated.");
      } else {
        await apiClient.post<Crop>("/api/crops", payload, {
          authenticated: true,
        });
        toast.success("Crop created.");
      }

      await refreshAfterMutation();
      closeForm();
    } catch (error) {
      setFormError(getErrorMessage(error));
      void queryClient.invalidateQueries({ queryKey: ["admin", "crops"] });
    } finally {
      submittingRef.current = false;
      setIsSubmittingCrop(false);
    }
  };

  const handleToggleCropActive = async (crop: Crop) => {
    if (submittingRef.current) return;

    submittingRef.current = true;
    setCropActionId(crop._id);

    try {
      await apiClient.patch<Crop>(
        `/api/crops/${crop._id}`,
        { isActive: !crop.isActive },
        { authenticated: true },
      );
      toast.success(
        crop.isActive ? `${crop.name} deactivated.` : `${crop.name} activated.`,
      );
      await refreshAfterMutation();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      submittingRef.current = false;
      setCropActionId(null);
    }
  };

  const handleDeleteCrop = async () => {
    if (!cropToDelete || submittingRef.current) return;
    const crop = cropToDelete;

    submittingRef.current = true;
    setCropActionId(crop._id);

    try {
      await apiClient.delete(`/api/crops/${crop._id}`, { authenticated: true });
      toast.success(`${crop.name} deleted.`);
      await refreshAfterMutation();
    } catch (error) {
      toast.error(getErrorMessage(error));
      if (error instanceof ApiClientError && error.statusCode === 409) {
        toast.error("Deactivate this crop instead of deleting it.");
      }
      await queryClient.invalidateQueries({ queryKey: ["admin", "crops"] });
    } finally {
      submittingRef.current = false;
      setCropActionId(null);
      setCropToDelete(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-main">
            Crop Catalog
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Manage the crop list available for operator harvest batches.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            isLoading={cropsQuery.isFetching}
            onClick={() => void cropsQuery.refetch()}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={openCreateForm}
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            New Crop
          </Button>
        </div>
      </div>

      {cropsQuery.isLoading ? (
        <p className="py-10 text-center text-sm text-text-muted" role="status">
          Loading crops...
        </p>
      ) : cropsQuery.error ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-sm text-destructive">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
          <p>{getErrorMessage(cropsQuery.error)}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void cropsQuery.refetch()}
          >
            Retry
          </Button>
        </div>
      ) : crops.length === 0 ? (
        <div className="rounded-xl border border-border-subtle bg-surface py-12 text-center text-sm text-text-muted">
          No crops yet. Create one to get started.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border-subtle bg-surface">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-border-subtle text-xs uppercase tracking-wider text-text-muted">
                <th className="p-4 font-medium">Crop</th>
                <th className="p-4 font-medium">Category</th>
                <th className="p-4 font-medium">Season</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {crops.map((crop) => (
                <tr key={crop._id}>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <Image
                        src={crop.imageUrl}
                        alt={crop.name}
                        width={44}
                        height={44}
                        unoptimized
                        className="h-11 w-11 shrink-0 rounded-lg object-cover"
                      />
                      <div>
                        <p className="font-medium">{crop.name}</p>
                        <p className="max-w-md text-xs text-text-muted">
                          {crop.description}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-xs">{crop.category}</td>
                  <td className="p-4 text-xs">{crop.season}</td>
                  <td className="p-4">
                    <Badge variant={crop.isActive ? "accent" : "neutral"}>
                      {crop.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="p-4">
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditForm(crop)}
                        leftIcon={
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        }
                      >
                        Edit
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        isLoading={cropActionId === crop._id}
                        onClick={() => void handleToggleCropActive(crop)}
                      >
                        {crop.isActive ? "Deactivate" : "Activate"}
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={cropActionId !== null}
                        onClick={() => setCropToDelete(crop)}
                        leftIcon={
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        }
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="crop-form-title"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border-subtle bg-surface p-6 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="crop-form-title"
                  className="text-xl font-bold text-text-main"
                >
                  {editingCrop ? "Edit Crop" : "New Crop"}
                </h2>
                <p className="mt-1 text-sm text-text-muted">
                  Fields marked with * are required.
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={closeForm}
                aria-label="Close crop form"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCropSubmit} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-text-main">
                  Name <span className="text-destructive">*</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={cropForm.name}
                    onChange={(event) =>
                      setCropForm((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </label>

                <label className="block text-sm font-medium text-text-main">
                  Category <span className="text-destructive">*</span>
                  <select
                    required
                    value={cropForm.category}
                    onChange={(event) =>
                      setCropForm((current) => ({
                        ...current,
                        category: event.target.value as CropCategory,
                      }))
                    }
                    className={INPUT_CLASS}
                  >
                    {CROP_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-sm font-medium text-text-main">
                  Season <span className="text-destructive">*</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={cropForm.season}
                    onChange={(event) =>
                      setCropForm((current) => ({
                        ...current,
                        season: event.target.value,
                      }))
                    }
                    placeholder="e.g. Winter"
                    className={INPUT_CLASS}
                  />
                </label>

                <label className="block text-sm font-medium text-text-main">
                  Image URL <span className="text-destructive">*</span>
                  <input
                    type="url"
                    required
                    value={cropForm.imageUrl}
                    onChange={(event) =>
                      setCropForm((current) => ({
                        ...current,
                        imageUrl: event.target.value,
                      }))
                    }
                    placeholder="https://example.com/crop.jpg"
                    className={INPUT_CLASS}
                  />
                </label>
              </div>

              <label className="block text-sm font-medium text-text-main">
                Description <span className="text-destructive">*</span>
                <textarea
                  required
                  minLength={10}
                  maxLength={1000}
                  rows={3}
                  value={cropForm.description}
                  onChange={(event) =>
                    setCropForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border-subtle pt-4">
                <Button variant="outline" size="md" onClick={closeForm}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={isSubmittingCrop}
                >
                  {editingCrop ? "Save Changes" : "Create Crop"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {cropToDelete && (
        <ConfirmDialog
          title={`Delete "${cropToDelete.name}"?`}
          description={
            <>
              You are about to permanently delete the crop{" "}
              <span className="font-semibold text-text-main">
                {cropToDelete.name}
              </span>{" "}
              ({cropToDelete.category} · {cropToDelete.season}). This action
              cannot be undone. Deactivate the crop instead if you only want to
              hide it from new batches.
            </>
          }
          confirmLabel="Delete crop"
          isLoading={cropActionId === cropToDelete._id}
          onConfirm={() => void handleDeleteCrop()}
          onCancel={() => setCropToDelete(null)}
        />
      )}
    </div>
  );
}
