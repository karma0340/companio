import { getAdminSafetyData } from "@/lib/admin-safety-queries";
import { SafetyIncidentsManager } from "@/components/admin/safety-incidents-manager";

export const revalidate = 0; // Fresh real-time data on every load

export const metadata = {
  title: "Meetzy Operations | Safety, SOS & Incident Control",
  description: "Monitor live GPS panic alerts, emergency escalations, 48-hour dispute freezes, and member grievance tickets.",
};

export default async function AdminSafetyPage() {
  const data = await getAdminSafetyData();

  return <SafetyIncidentsManager initialData={data} />;
}
