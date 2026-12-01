import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin/auth";
import { writeAdminAuditLog } from "@/lib/admin/audit";
import {
  createRazorpayXUpiPayout,
  ensureRazorpayXContactAndUpiFundAccount,
  isRazorpayXConfigured,
} from "@/lib/razorpay";

export async function POST(
  request: NextRequest,
  context: { params: { transactionId: string } }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const txId = context.params.transactionId;
  try {
    const body = await request.json();
    const action = String(body.action || "");
    const utr = typeof body.utr === "string" ? body.utr.trim() : "";
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";

    const tx = await prisma.transaction.findUnique({
      where: { id: txId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            companion: {
              select: {
                id: true,
                displayName: true,
                upiId: true,
                razorpayContactId: true,
                razorpayFundAccountId: true,
              },
            },
          },
        },
      },
    });

    if (!tx || tx.type !== "WALLET_CASHOUT") {
      return NextResponse.json(
        { success: false, error: "Cashout transaction not found." },
        { status: 404 }
      );
    }

    if (tx.status !== "PENDING") {
      return NextResponse.json(
        { success: false, error: `Cashout already processed (${tx.status}).` },
        { status: 400 }
      );
    }

    if (action === "mark_settled") {
      const reference = utr || `manual_upi_${Date.now()}`;
      await prisma.transaction.update({
        where: { id: tx.id },
        data: {
          status: "SUCCESS",
          gatewayTransactionId: reference,
          failureReason: null,
        },
      });

      await writeAdminAuditLog({
        adminEmail: auth.session.email,
        action: "PAYOUT_MARKED_SETTLED",
        targetType: "Transaction",
        targetId: tx.id,
        details: { amount: tx.amount, upiId: tx.recipientUpiId, utr: reference },
      });

      revalidatePath("/admin");
      revalidatePath("/admin/payouts");
      revalidatePath("/admin/transactions");
      revalidatePath("/wallet");
      revalidatePath("/companion/dashboard");

      return NextResponse.json({
        success: true,
        message: `Payout of ₹${tx.amount} marked settled (${reference}).`,
      });
    }

    if (action === "dispatch_razorpayx") {
      if (!isRazorpayXConfigured()) {
        return NextResponse.json(
          { success: false, error: "RazorpayX is not configured in environment." },
          { status: 400 }
        );
      }

      const upiId = tx.recipientUpiId || tx.user.companion?.upiId;
      if (!upiId) {
        return NextResponse.json(
          { success: false, error: "Host has no UPI ID set for RazorpayX dispatch." },
          { status: 400 }
        );
      }

      const fundRes = await ensureRazorpayXContactAndUpiFundAccount({
        userId: tx.userId,
        name: tx.user.companion?.displayName || tx.user.name || "Meetzy Host",
        email: tx.user.email,
        phone: tx.user.phone,
        upiId,
        existingContactId: tx.user.companion?.razorpayContactId,
        existingFundAccountId: tx.user.companion?.razorpayFundAccountId,
      });

      if (!fundRes.success || !fundRes.fundAccountId) {
        return NextResponse.json(
          { success: false, error: fundRes.error || "Failed to provision RazorpayX fund account." },
          { status: 400 }
        );
      }

      if (tx.user.companion?.id) {
        await prisma.companion.update({
          where: { id: tx.user.companion.id },
          data: {
            razorpayContactId: fundRes.contactId,
            razorpayFundAccountId: fundRes.fundAccountId,
            upiVerified: true,
          },
        });
      }

      const payoutRes = await createRazorpayXUpiPayout({
        fundAccountId: fundRes.fundAccountId,
        amountInPaise: Math.round(Number(tx.netAmount) * 100),
        referenceId: `mtz_admin_${tx.id.slice(-12)}`,
        narration: "Meetzy Host Payout",
        idempotencyKey: `adm_${tx.id}`,
      });

      if (payoutRes.status === "FAILED") {
        await prisma.$transaction([
          prisma.transaction.update({
            where: { id: tx.id },
            data: {
              status: "FAILED",
              gateway: "RAZORPAY",
              gatewayTransactionId: payoutRes.payoutId || tx.gatewayTransactionId,
              failureReason: payoutRes.error || "RazorpayX payout failed",
            },
          }),
          prisma.user.update({
            where: { id: tx.userId },
            data: { walletBalance: { increment: tx.amount } },
          }),
        ]);

        return NextResponse.json(
          { success: false, error: payoutRes.error || "RazorpayX rejected payout; balance re-credited." },
          { status: 400 }
        );
      }

      await prisma.transaction.update({
        where: { id: tx.id },
        data: {
          status: payoutRes.status === "SUCCESS" ? "SUCCESS" : "PENDING",
          gateway: "RAZORPAY",
          gatewayTransactionId: payoutRes.payoutId || payoutRes.utr || tx.gatewayTransactionId,
          failureReason: null,
        },
      });

      await writeAdminAuditLog({
        adminEmail: auth.session.email,
        action: "PAYOUT_RAZORPAYX_DISPATCHED",
        targetType: "Transaction",
        targetId: tx.id,
        details: { payoutId: payoutRes.payoutId, status: payoutRes.status, upiId },
      });

      revalidatePath("/admin");
      revalidatePath("/admin/payouts");
      revalidatePath("/admin/transactions");
      revalidatePath("/wallet");

      return NextResponse.json({
        success: true,
        message: `RazorpayX payout ${payoutRes.payoutId} status: ${payoutRes.status}.`,
      });
    }

    if (action === "reject_recredit") {
      await prisma.$transaction([
        prisma.transaction.update({
          where: { id: tx.id },
          data: {
            status: "FAILED",
            failureReason: reason || "Rejected & refunded to wallet by admin",
          },
        }),
        prisma.user.update({
          where: { id: tx.userId },
          data: {
            walletBalance: { increment: tx.amount },
          },
        }),
      ]);

      await writeAdminAuditLog({
        adminEmail: auth.session.email,
        action: "PAYOUT_REJECTED_RECREDITED",
        targetType: "Transaction",
        targetId: tx.id,
        details: { amount: tx.amount, reason },
      });

      revalidatePath("/admin");
      revalidatePath("/admin/payouts");
      revalidatePath("/admin/transactions");
      revalidatePath("/wallet");
      revalidatePath("/companion/dashboard");

      return NextResponse.json({
        success: true,
        message: `Cashout rejected and ₹${tx.amount} returned to host wallet.`,
      });
    }

    return NextResponse.json(
      { success: false, error: "Invalid payout action." },
      { status: 400 }
    );
  } catch (err) {
    console.error("[ADMIN_PAYOUT_ACTION_ERROR]", err);
    return NextResponse.json(
      { success: false, error: "Failed to process cashout action." },
      { status: 500 }
    );
  }
}
