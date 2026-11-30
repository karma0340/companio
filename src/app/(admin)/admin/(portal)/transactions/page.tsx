import { getAdminTransactions } from "@/lib/admin-transaction-queries";
import { TransactionsLedgerManager } from "@/components/admin/transactions-ledger-manager";

export const revalidate = 0; // Fresh real-time data on every load

export const metadata = {
  title: "Meetzy Operations | Payments & Refunds Ledger",
  description: "Complete financial record of user payments, escrow deposits, failures & processed refunds.",
};

export default async function AdminTransactionsPage() {
  const data = await getAdminTransactions();

  return <TransactionsLedgerManager initialData={data} />;
}
