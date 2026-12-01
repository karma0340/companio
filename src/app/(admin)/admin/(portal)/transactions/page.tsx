import React from "react";
import { requireAdminPage } from "@/lib/admin/auth";
import { getTransactionsLedgerData } from "@/lib/admin/finance-queries";
import { TransactionsLedger } from "@/components/admin/finance/transactions-ledger";

export const dynamic = "force-dynamic";

export default async function AdminTransactionsPage({
  searchParams,
}: {
  searchParams?: { key?: string | string[] };
}) {
  await requireAdminPage(searchParams);
  const data = await getTransactionsLedgerData();

  return <TransactionsLedger data={data} />;
}
