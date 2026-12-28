import { redirect } from "next/navigation";

// Stripe Checkout returns buyers to /dashboard/orders/payment-success or
// /dashboard/orders/payment-cancelled (backend-configured URLs). Payment is
// confirmed only by the backend webhook, so show authoritative order status
// on the buyer page instead of assuming the redirect means success.
export default async function StripeReturnPage({
  params,
}: {
  params: Promise<{ status: string }>;
}) {
  await params;
  redirect("/dashboard/user/orders");
}
