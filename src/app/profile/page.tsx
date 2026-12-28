import { redirect } from "next/navigation";

// Compatibility route: profile now lives in the unified dashboard.
export default function ProfileCompatibilityPage() {
  redirect("/dashboard/profile");
}
