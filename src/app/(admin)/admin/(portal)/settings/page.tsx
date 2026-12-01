import React from "react";
import { requireAdminPage } from "@/lib/admin/auth";
import { getSettingsConsoleData } from "@/lib/admin/catalog-users-queries";
import { CatalogAuditManager } from "@/components/admin/settings/catalog-audit-manager";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams?: { key?: string | string[] };
}) {
  await requireAdminPage(searchParams);
  const data = await getSettingsConsoleData();

  return <CatalogAuditManager data={data} />;
}
