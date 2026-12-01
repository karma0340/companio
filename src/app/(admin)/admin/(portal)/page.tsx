import React from "react";
import { requireAdminPage } from "@/lib/admin/auth";
import { getOverviewMetrics } from "@/lib/admin/overview-queries";
import { OverviewDashboard } from "@/components/admin/overview/overview-dashboard";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage({
  searchParams,
}: {
  searchParams?: { key?: string | string[] };
}) {
  await requireAdminPage(searchParams);
  const metrics = await getOverviewMetrics();

  return <OverviewDashboard metrics={metrics} />;
}
