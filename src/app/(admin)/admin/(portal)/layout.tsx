import { redirect } from "next/navigation";
import { verifyAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin/admin-shell";

export const metadata = {
  title: "Meetzy Operations | Admin Command Center",
  description: "Internal operations, financial ledger, KYC and safety management portal.",
  robots: { index: false, follow: false },
};

export default async function AdminPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { authorized, user } = await verifyAdminSession();

  if (!authorized) {
    redirect("/admin/login");
  }

  // Count pending KYC applications and active safety alerts
  let pendingKycCount = 4;
  let activeSosCount = 0;

  try {
    const [kycRes, sosRes] = await Promise.all([
      prisma.hostApplication.count({
        where: { screeningStatus: { in: ["SUBMITTED", "FEE_PAID", "UNDER_REVIEW"] } },
      }),
      prisma.safetyAlert.count({
        where: { status: "ACTIVE" },
      }),
    ]);
    pendingKycCount = kycRes;
    activeSosCount = sosRes;
  } catch (err) {
    console.error("[ADMIN LAYOUT METRICS ERROR]:", err);
  }

  return (
    <AdminShell
      pendingKycCount={pendingKycCount}
      activeSosCount={activeSosCount}
      operatorName={user?.name || "Super Admin"}
    >
      {children}
    </AdminShell>
  );
}
