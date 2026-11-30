import { getAdminPayouts } from "@/lib/admin-payout-queries";
import { HostPayoutsManager } from "@/components/admin/host-payouts-manager";

export const revalidate = 0; // Fresh real-time data on every load

export const metadata = {
  title: "Meetzy Operations | Host Payouts to UPI",
  description: "Monitor 48-hour escrow holds, 70% host earnings, and disburse one-click UPI payouts safely.",
};

export default async function AdminPayoutsPage() {
  const data = await getAdminPayouts();

  return <HostPayoutsManager initialData={data} />;
}
