import React from "react";
import { requireAdminPage } from "@/lib/admin/auth";
import { getPayoutsConsoleData } from "@/lib/admin/finance-queries";
import { PayoutsManager } from "@/components/admin/finance/payouts-manager";

export const dynamic = "force-dynamic";

export default async function AdminPayoutsPage({
  searchParams,
}: {
  searchParams?: { key?: string | string[] };
}) {
  await requireAdminPage(searchParams);
  const data = await getPayoutsConsoleData();

  return <PayoutsManager data={data} />;
}
