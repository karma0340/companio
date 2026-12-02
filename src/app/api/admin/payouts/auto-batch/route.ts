import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdminApi } from "@/lib/admin/auth";
import { writeAdminAuditLog } from "@/lib/admin/audit";
import { runAutomatedHostPayoutBatch } from "@/lib/payouts";

export async function POST() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const batch = await runAutomatedHostPayoutBatch();

    await writeAdminAuditLog({
      adminEmail: auth.session.email,
      action: "ADMIN_AUTO_PAYOUT_BATCH",
      targetType: "System",
      targetId: "payout-batch",
      details: {
        razorpayXConfigured: batch.razorpayXConfigured,
        dispatchedCount: batch.dispatchedCount,
        dispatchedAmount: batch.dispatchedAmount,
        readyForManualCount: batch.readyForManualCount,
        readyForManualAmount: batch.readyForManualAmount,
      },
    });

    revalidatePath("/admin");
    revalidatePath("/admin/payouts");
    revalidatePath("/admin/transactions");

    const message = batch.razorpayXConfigured
      ? batch.dispatchedCount > 0
        ? `Auto-dispatched ${batch.dispatchedCount} payouts totaling ₹${batch.dispatchedAmount.toLocaleString("en-IN")} via RazorpayX.`
        : "No settled host balances are pending auto-payout right now."
      : batch.readyForManualCount > 0
      ? `${batch.readyForManualCount} hosts are ready for payout totaling ₹${batch.readyForManualAmount.toLocaleString("en-IN")}. Use "Pay Now" below with UPI QR + UTR.`
      : "No settled host balances are pending right now.";

    return NextResponse.json({
      success: true,
      message,
      batch,
    });
  } catch (error) {
    console.error("[ADMIN AUTO BATCH ERROR]:", error);
    return NextResponse.json(
      { success: false, error: (error as Error).message || "Auto payout check failed." },
      { status: 500 }
    );
  }
}
