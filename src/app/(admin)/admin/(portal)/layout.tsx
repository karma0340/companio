import { redirect } from "next/navigation";
import { verifyAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { AdminSidebar } from "@/components/admin/admin-sidebar";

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
  let pendingKycCount = 0;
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
    <div className="min-h-screen bg-[#ECECE9] text-[#141416] font-sans antialiased flex p-3 sm:p-4 gap-4 selection:bg-[#E2F952] selection:text-[#111111]">
      {/* Floating Left Sidebar (Image 1 LeaseFlow inspired) */}
      <div className="hidden lg:block h-[calc(100vh-2rem)] sticky top-4">
        <AdminSidebar
          pendingKycCount={pendingKycCount}
          activeSosCount={activeSosCount}
          operatorName={user?.name || "Super Admin"}
        />
      </div>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 h-full overflow-y-auto">
        <div className="max-w-7xl w-full mx-auto pb-12">
          {children}
        </div>
      </main>
    </div>
  );
}
