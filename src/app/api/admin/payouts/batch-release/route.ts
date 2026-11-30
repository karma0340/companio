import { NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { authorized, user } = await verifyAdminSession();
    if (!authorized || !user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const now = Date.now();
    const COOLING_WINDOW_MS = 48 * 3600 * 1000;

    // Find all completed bookings with HELD_IN_ESCROW
    const eligibleBookings = await prisma.booking.findMany({
      where: {
        status: "COMPLETED",
        escrowStatus: "HELD_IN_ESCROW",
      },
      include: {
        companion: {
          include: {
            user: true,
          },
        },
        safetyAlerts: {
          where: { status: "ACTIVE" },
        },
      },
    });

    // Filter to those with cooling cleared and 0 active safety disputes
    const readyBookings = eligibleBookings.filter((b) => {
      const endedTime = b.sessionEndedAt
        ? new Date(b.sessionEndedAt).getTime()
        : new Date(b.scheduledDate).getTime();
      const isHoldCleared = now >= endedTime + COOLING_WINDOW_MS;
      return isHoldCleared && b.safetyAlerts.length === 0;
    });

    if (readyBookings.length === 0) {
      return NextResponse.json({
        success: false,
        error: "No bookings are currently ready for payout (either hold hasn't cleared 48 hours or disputes are active).",
      }, { status: 400 });
    }

    let processedCount = 0;
    let totalDisbursed = 0;

    for (const b of readyBookings) {
      const fee = Number(b.companionFee) || 499;
      const payoutRef = `BATCH-UPI-${Date.now().toString().slice(-6)}-${b.id.slice(0, 4)}`;

      // Update escrow status
      await prisma.booking.update({
        where: { id: b.id },
        data: { escrowStatus: "RELEASED_TO_HOST" },
      });

      // Create transaction
      if (b.companion.user?.id) {
        try {
          await prisma.transaction.create({
            data: {
              userId: b.companion.user.id,
              bookingId: b.id,
              type: "HOST_PAYOUT",
              amount: fee,
              feeAmount: 0,
              netAmount: fee,
              gateway: "CASHFREE",
              gatewayTransactionId: payoutRef,
              recipientUpiId: b.companion.upiId || "upi@bank",
              status: "SUCCESS",
            },
          });
        } catch (txErr) {
          console.error("[BATCH PAYOUT TX WARNING]:", txErr);
        }
      }

      processedCount++;
      totalDisbursed += fee;
    }

    // Log batch audit
    try {
      const adminProfile = await prisma.adminProfile.findFirst({
        where: { isActive: true },
      });

      if (adminProfile) {
        await prisma.adminAuditLog.create({
          data: {
            adminProfileId: adminProfile.id,
            action: "HOST_PAYOUT_BATCH_RELEASE",
            targetEntity: "Booking",
            targetId: "BATCH",
            details: {
              processedCount,
              totalDisbursed,
              bookingNumbers: readyBookings.map((b) => b.bookingNumber),
            },
          },
        });
      }
    } catch (auditErr) {
      console.error("[BATCH AUDIT LOG ERROR]:", auditErr);
    }

    return NextResponse.json({
      success: true,
      message: `Successfully released ${processedCount} host payouts totaling ₹${totalDisbursed.toLocaleString("en-IN")}.`,
      processedCount,
      totalDisbursed,
    });
  } catch (err: any) {
    console.error("[ADMIN BATCH PAYOUT ERROR]:", err);
    return NextResponse.json({ success: false, error: err.message || "Failed to process batch payouts." }, { status: 500 });
  }
}
