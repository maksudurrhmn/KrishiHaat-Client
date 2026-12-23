"use client";

import { Button } from "@/components/ui";
import { ApiClientError, apiClient } from "@/lib/api/client";
import { authClient } from "@/lib/auth/client";
import { formatCurrency } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import type { Batch, Order } from "@/types";
import { AlertCircle } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";

const getErrorMessage = (e: unknown) => (e instanceof ApiClientError || e instanceof Error ? e.message : "Something went wrong. Please try again.");

export function HarvestOrderDialog({ batch, onClose }: { batch: Batch; onClose: () => void }) {
  const { user } = useAuth();
  const submittingRef = useRef(false);
  const [quantityKg, setQuantityKg] = useState(String(batch.minOrderKg));
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [district, setDistrict] = useState(user?.district ?? "");
  const [address, setAddress] = useState(user?.address ?? "");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const quantity = Number(quantityKg);
  const estimatedTotal =
    Number.isInteger(quantity) && quantity >= batch.minOrderKg && quantity <= batch.availableKg
      ? quantity * batch.pricePerKg + batch.deliveryCharge
      : null;

  const handlePlaceOrder = async (event: FormEvent) => {
    event.preventDefault();
    if (submittingRef.current) return;
    const trimmedPhone = phone.trim();
    const trimmedDistrict = district.trim();
    const trimmedAddress = address.trim();
    if (!trimmedPhone || !trimmedDistrict || !trimmedAddress) {
      setFormError("Phone number, delivery district, and delivery address are required.");
      return;
    }
    if (!Number.isInteger(quantity) || quantity < batch.minOrderKg || quantity > batch.availableKg) {
      setFormError(`Enter a whole number between ${batch.minOrderKg} kg and ${batch.availableKg} kg.`);
      return;
    }
    submittingRef.current = true;
    setIsSubmitting(true);
    setFormError(null);
    try {
      const profileUpdate = await authClient.updateUser({ phone: trimmedPhone, district: trimmedDistrict, address: trimmedAddress });
      if (profileUpdate.error) throw new Error(profileUpdate.error.message || "Could not save your delivery details. Please try again.");
      const response = await apiClient.post<Order>("/api/orders", { batchId: batch._id, quantityKg: quantity }, { authenticated: true });
      if (!response.data) throw new Error("Order could not be created.");
      const checkout = await apiClient.post<{ checkoutUrl: string }>("/api/payments/create-checkout-session", { orderId: response.data._id }, { authenticated: true });
      if (!checkout.data?.checkoutUrl) throw new Error("Stripe checkout URL was not returned.");
      window.location.assign(checkout.data.checkoutUrl);
    } catch (e) {
      setFormError(getErrorMessage(e));
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="checkout-title">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border-subtle bg-surface p-6 shadow-lg">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="checkout-title" className="text-xl font-bold text-text-main">Pre-order {batch.cropName}</h2>
            <p className="mt-1 text-sm text-text-muted">{batch.title}</p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close checkout">Close</Button>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-background p-4 text-sm">
          <div><dt className="text-xs text-text-muted">Price per kg</dt><dd className="font-medium text-text-main">{formatCurrency(batch.pricePerKg)}</dd></div>
          <div><dt className="text-xs text-text-muted">Available</dt><dd className="font-medium text-text-main">{batch.availableKg} kg</dd></div>
          <div><dt className="text-xs text-text-muted">Minimum order</dt><dd className="font-medium text-text-main">{batch.minOrderKg} kg</dd></div>
          <div><dt className="text-xs text-text-muted">Delivery charge</dt><dd className="font-medium text-text-main">{formatCurrency(batch.deliveryCharge)}</dd></div>
        </dl>
        {formError && <div className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"><AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" /><span>{formError}</span></div>}
        <form onSubmit={handlePlaceOrder} className="mt-5 space-y-4">
          <label className="block text-sm font-medium text-text-main">Quantity (kg) <span className="text-destructive">*</span><input type="number" inputMode="numeric" min={batch.minOrderKg} max={batch.availableKg} step={1} required value={quantityKg} onChange={(e) => setQuantityKg(e.target.value)} className="mt-1.5 w-full rounded-lg border border-border-subtle bg-background px-3.5 py-2.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary" /></label>
          <label className="block text-sm font-medium text-text-main">Buyer Phone <span className="text-destructive">*</span><input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01700000000" className="mt-1.5 w-full rounded-lg border border-border-subtle bg-background px-3.5 py-2.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary" /></label>
          <label className="block text-sm font-medium text-text-main">Delivery District <span className="text-destructive">*</span><input type="text" required value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="e.g. Dhaka" className="mt-1.5 w-full rounded-lg border border-border-subtle bg-background px-3.5 py-2.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary" /></label>
          <label className="block text-sm font-medium text-text-main">Delivery Address <span className="text-destructive">*</span><input type="text" required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street address or area" className="mt-1.5 w-full rounded-lg border border-border-subtle bg-background px-3.5 py-2.5 text-sm font-normal text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary" /></label>
          <div className="flex items-center justify-between border-t border-border-subtle pt-4"><span className="text-sm text-text-muted">Total (incl. delivery)</span><span className="text-lg font-semibold text-primary">{estimatedTotal !== null ? formatCurrency(estimatedTotal) : "—"}</span></div>
          <Button type="submit" variant="primary" size="lg" isLoading={isSubmitting} className="w-full">Continue to Stripe Checkout</Button>
          <p className="text-center text-xs text-text-muted">Your delivery details are saved to your profile before the order is placed.</p>
        </form>
      </div>
    </div>
  );
}
