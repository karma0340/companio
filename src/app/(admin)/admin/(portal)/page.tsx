import { getDashboardOverviewMetrics } from "@/lib/admin-queries";
import { CockpitView } from "@/components/admin/cockpit-view";

export const revalidate = 0; // Fresh real-time data on every navigation

export default async function AdminDashboardPage() {
  const metrics = await getDashboardOverviewMetrics();

  return <CockpitView data={metrics} />;
}
