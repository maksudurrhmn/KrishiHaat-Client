import { redirect } from "next/navigation";

// Compatibility route: operator dashboard now lives in the unified dashboard.
export default function OperatorCompatibilityPage() {
  redirect("/dashboard/operator");
}
