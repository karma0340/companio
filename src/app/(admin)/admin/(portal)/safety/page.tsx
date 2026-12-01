import React from "react";
import { requireAdminPage } from "@/lib/admin/auth";
import { getSafetyConsoleData } from "@/lib/admin/safety-queries";
import { SafetyConsole } from "@/components/admin/safety/safety-console";

export const dynamic = "force-dynamic";

export default async function AdminSafetyPage({
  searchParams,
}: {
  searchParams?: { key?: string | string[] };
}) {
  await requireAdminPage(searchParams);
  const data = await getSafetyConsoleData();

  return <SafetyConsole data={data} />;
}
