import { getAdminCompanions } from "@/lib/admin-companion-queries";
import { CompanionsDirectoryManager } from "@/components/admin/companions-directory-manager";

export const revalidate = 0; // Fresh real-time data on every load

export const metadata = {
  title: "Meetzy Operations | Active Companions Directory",
  description: "Live management of verified companions, hourly rates, availability and reviews.",
};

export default async function AdminCompanionsDirectoryPage() {
  const data = await getAdminCompanions();

  return <CompanionsDirectoryManager initialData={data} />;
}
