import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin/auth";
import { writeAdminAuditLog } from "@/lib/admin/audit";
import { dispatchHostUpiPayout, getHostWalletSummary } from "@/lib/payouts";
import { isValidUpiId } from "@/lib/razorpay";
import { PaymentGateway, TransactionStatus, TransactionType } from "@prisma/client";

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const userId = String(body.userId || "").trim();
    const amount = Math.round(Number(body.amount || 0) * 100) / 100;
    const method = String(body.method || "UPI_MANUAL").trim().toUpperCase();
    const includeLockedBalance = Boolean(body.includeLockedBalance);
    const customUpi = typeof body.upiId === "string" ? body.upiId.trim() : "";
    const rawUtr = typeof body.utr === "string" ? body.utr.trim() : "";
    const notes = typeof body.notes === "string" ? body.notes.trim() : "";

    if (!userId) {
      return NextResponse.json({ success: false, error: "Host user ID is required." }, { status: 400 });
    }

    if (!Number.isFinite(amount) || amount < 1) {
      return NextResponse.json({ success: false, error: "Payout amount must be at least ₹1." }, { status: 400 });
    }

    const hostUser = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        phone: true,
        walletBalance: true,
        companion: {
          select: {
            id: true,
            displayName: true,
            upiId: true,
          },
        },
      },
    });

    if (!hostUser) {
      return NextResponse.json({ success: false, error: "Host account not found." }, { status: 404 });
    }

    const targetUpi = customUpi || hostUser.companion?.upiId || "";
    if (!targetUpi || !isValidUpiId(targetUpi)) {
      return NextResponse.json(
        { success: false, error: "Valid Host UPI ID is required before sending money." },
        { status: 400 }
      );
    }

    const walletSummary = await getHostWalletSummary(userId);
    const maxPayable = includeLockedBalance
      ? walletSummary.walletBalance
      : walletSummary.withdrawableBalance;

    if (amount > maxPayable) {
      return NextResponse.json(
        {
          success: false,
          error: includeLockedBalance
            ? `Amount ₹${amount} exceeds Host wallet balance (₹${walletSummary.walletBalance.toFixed(2)}).`
            : `Only ₹${walletSummary.withdrawableBalance.toFixed(2)} has cleared the 48h hold (total wallet ₹${walletSummary.walletBalance.toFixed(2)}). Enable "Include 48h hold" if overriding manually.`,
        },
        { status: 400 }
      );
    }

    // Option 1: Automated RazorpayX instant payout
    if (method === "RAZORPAYX") {
      const rxRes = await dispatchHostUpiPayout({
        userId,
        amountInr: amount,
        upiId: targetUpi,
        narration: "Meetzy Admin Payout",
      });
      if (!rxRes.success) {
        return NextResponse.json(
          { success: false, error: rxRes.error || "RazorpayX payout failed." },
          { status: 400 }
        );
      }

      await writeAdminAuditLog({
        adminEmail: auth.session.email,
        action: "ADMIN_RAZORPAYX_PAYOUT",
        targetType: "User",
        targetId: userId,
        details: {
          hostName: hostUser.companion?.displayName || hostUser.name,
          amount,
          upiId: targetUpi,
          reference: rxRes.utr || rxRes.payoutId,
        },
      });

      revalidatePath("/admin");
      revalidatePath("/admin/payouts");
      revalidatePath("/admin/transactions");
      revalidatePath("/wallet");
      revalidatePath("/companion/dashboard");

      return NextResponse.json({
        success: true,
        message: `RazorpayX payout of ₹${amount} initiated to ${targetUpi} (${rxRes.utr || rxRes.payoutId}).`,
        utr: rxRes.utr || rxRes.payoutId,
        newWalletBalance: rxRes.newWalletBalance,
      });
    }

    // Option 2: Direct Manual UPI / Bank Transfer recorded with atomic wallet debit
    if (!rawUtr) {
      return NextResponse.json(
        { success: false, error: "Please enter the UTR / bank reference number after sending money." },
        { status: 400 }
      );
    }

    const txResult = await prisma.$transaction(async (tx) => {
      const debited = await tx.user.updateMany({
        where: {
          id: userId,
          walletBalance: { gte: amount },
        },
        data: {
          walletBalance: { decrement: amount },
        },
      });

      if (debited.count === 0) {
        throw new Error("Insufficient wallet balance (concurrent update prevented).");
      }

      const freshUser = await tx.user.findUnique({
        where: { id: userId },
        select: { walletBalance: true },
      });

      const createdTx = await tx.transaction.create({
        data: {
          userId,
          type: TransactionType.WALLET_CASHOUT,
          amount,
          feeAmount: 0,
          netAmount: amount,
          gateway: PaymentGateway.WALLET,
          gatewayTransactionId: rawUtr,
          recipientUpiId: targetUpi,
          notes:
            notes ||
            `Admin manual ${method === "IMPS_MANUAL" ? "IMPS/Bank" : "UPI"} payout${includeLockedBalance ? " (48h hold override)" : ""}`,
          status: TransactionStatus.SUCCESS,
        },
      });

      if (hostUser.companion?.id) {
        await tx.companion.update({
          where: { id: hostUser.companion.id },
          data: {
            upiVerified: true,
            ...(customUpi ? { upiId: customUpi } : {}),
          },
        });
      }

      return {
        txId: createdTx.id,
        newWalletBalance: Number(freshUser?.walletBalance || 0),
      };
    });

    await writeAdminAuditLog({
      adminEmail: auth.session.email,
      action: "ADMIN_MANUAL_PAYOUT",
      targetType: "Transaction",
      targetId: txResult.txId,
      details: {
        userId,
        hostName: hostUser.companion?.displayName || hostUser.name,
        amount,
        upiId: targetUpi,
        utr: rawUtr,
        method,
        includeLockedBalance,
        notes,
        remainingWalletBalance: txResult.newWalletBalance,
      },
    });

    revalidatePath("/admin");
    revalidatePath("/admin/payouts");
    revalidatePath("/admin/transactions");
    revalidatePath("/wallet");
    revalidatePath("/companion/dashboard");

    return NextResponse.json({
      success: true,
      transactionId: txResult.txId,
      utr: rawUtr,
      newWalletBalance: txResult.newWalletBalance,
      message: `Sent & recorded ₹${amount.toLocaleString("en-IN")} to ${hostUser.companion?.displayName || hostUser.name || "Host"} (${targetUpi}) · UTR: ${rawUtr}`,
    });
  } catch (error) {
    console.error("[ADMIN MANUAL PAYOUT ERROR]:", error);
    return NextResponse.json(
      { success: false, error: (error as Error).message || "Failed to record manual payout." },
      { status: 500 }
    );
  }
}
