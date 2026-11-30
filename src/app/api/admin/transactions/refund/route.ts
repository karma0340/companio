import { NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { authorized } = await verifyAdminSession();
    if (!authorized) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { transactionId, reason } = body;

    if (!transactionId) {
      return NextResponse.json({ success: false, error: "Transaction ID is required." }, { status: 400 });
    }

    const transaction = await prisma.transaction.findUnique({
      where: { id: transactionId },
      include: { booking: true },
    });

    if (!transaction) {
      return NextResponse.json({ success: false, error: "Transaction not found." }, { status: 404 });
    }

    if (transaction.status === "REFUNDED") {
      return NextResponse.json({ success: false, error: "This transaction has already been refunded." }, { status: 400 });
    }

    // Update transaction to REFUNDED
    const updated = await prisma.transaction.update({
      where: { id: transactionId },
      data: {
        status: "REFUNDED",
        failureReason: reason || "Operator manual full refund to original payment source",
      },
    });

    // If linked to a booking, update booking escrow
    if (transaction.bookingId) {
      try {
        await prisma.booking.update({
          where: { id: transaction.bookingId },
          data: {
            status: "CANCELLED",
            escrowStatus: "REFUNDED_TO_MEMBER",
          },
        });
      } catch (bErr) {
        console.warn("[BOOKING ESCROW SYNC WARNING]:", bErr);
      }
    }

    // Record Audit Log
    try {
      const adminProfile = await prisma.adminProfile.findFirst({
        where: { isActive: true },
      });

      if (adminProfile) {
        await prisma.adminAuditLog.create({
          data: {
            adminProfileId: adminProfile.id,
            action: "TRANSACTION_REFUND_EXECUTED",
            targetEntity: "Transaction",
            targetId: transactionId,
            details: {
              gatewayId: transaction.gatewayTransactionId,
              refundAmount: Number(transaction.amount),
              bookingNumber: transaction.booking?.bookingNumber || null,
              reason: reason || "Operator manual refund executed",
            },
          },
        });
      }
    } catch (auditErr) {
      console.error("[AUDIT LOG ERROR]:", auditErr);
    }

    return NextResponse.json({
      success: true,
      message: `Refund of ₹${Number(transaction.amount)} for ${transaction.gatewayTransactionId || transaction.id} has been initiated.`,
      transaction: updated,
    });
  } catch (err: any) {
    console.error("[ADMIN TRANSACTION REFUND ERROR]:", err);
    return NextResponse.json({ success: false, error: err.message || "Failed to process refund." }, { status: 500 });
  }
}
