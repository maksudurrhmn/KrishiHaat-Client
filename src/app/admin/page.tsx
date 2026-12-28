import { redirect } from "next/navigation";

// Compatibility route: admin dashboard now lives in the unified dashboard.
export default function AdminCompatibilityPage() {
  redirect("/dashboard/admin");
}
