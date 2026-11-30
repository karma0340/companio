import { getAdminHostApplications } from "@/lib/admin-host-queries";
import { HostApprovalsManager } from "@/components/admin/host-approvals-manager";

export const revalidate = 0; // Fresh real-time data on every load

export const metadata = {
  title: "Meetzy Operations | Host Approvals & KYC Screening",
  description: "Verify government ID, live selfie photos, and approve companions to go live.",
};

export default async function AdminHostKycPage() {
  const data = await getAdminHostApplications();

  return <HostApprovalsManager initialData={data} />;
}
