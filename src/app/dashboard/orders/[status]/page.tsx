import { redirect } from "next/navigation";

// Compatibility redirect for checkout sessions created before the dedicated
// /dashboard/user/payment-* pages existed. Payment is never inferred from the URL.
export default async function StripeReturnPage({
  params,
  searchParams,
}: {
  params: Promise<{ status: string }>;
  searchParams: Promise<{ session_id?: string | string[] }>;
}) {
  const [{ status }, query] = await Promise.all([params, searchParams]);
  const sessionId =
    typeof query.session_id === "string" ? query.session_id : null;
  const suffix = sessionId
    ? `?session_id=${encodeURIComponent(sessionId)}`
    : "";

  if (status === "payment-success") {
    redirect(`/dashboard/user/payment-success${suffix}`);
  }
  if (status === "payment-cancelled") {
    redirect(`/dashboard/user/payment-failed${suffix}`);
  }
  redirect("/dashboard/user/orders");
}
