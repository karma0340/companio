import React from "react";
import { requireAdminPage } from "@/lib/admin/auth";
import { getHostsConsoleData } from "@/lib/admin/hosts-queries";
import { HostsManager } from "@/components/admin/hosts/hosts-manager";

export const dynamic = "force-dynamic";

export default async function AdminHostsPage({
  searchParams,
}: {
  searchParams?: { key?: string | string[] };
}) {
  await requireAdminPage(searchParams);
  const data = await getHostsConsoleData();

  return <HostsManager data={data} />;
}
