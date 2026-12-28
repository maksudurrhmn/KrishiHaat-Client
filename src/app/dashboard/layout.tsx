import { DashboardShell } from "@/components/features/dashboard/dashboard-shell";

export default function DashboardLayout(props: LayoutProps<"/dashboard">) {
  return <DashboardShell>{props.children}</DashboardShell>;
}
