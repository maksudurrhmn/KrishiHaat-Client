import { redirect } from "next/navigation";

// Compatibility route: migrated to the unified user dashboard.
export default function BuyerCompatibilityPage() {
  redirect("/dashboard/user");
}
