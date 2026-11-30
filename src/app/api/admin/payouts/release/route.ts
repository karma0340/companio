import { NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { authorized, user } = await verifyAdminSession();
    if (!authorized || !user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { bookingId, referenceId } = body;

    if (!bookingId) {
      return NextResponse.json({ success: false, error: "Booking ID is required." }, { status: 400 });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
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

    if (!booking) {
      return NextResponse.json({ success: false, error: "Booking not found." }, { status: 404 });
    }

    if (booking.safetyAlerts.length > 0) {
      return NextResponse.json({
        success: false,
        error: "Cannot release payout: this meetup has an active safety dispute or alert under investigation.",
      }, { status: 400 });
    }

    if (booking.escrowStatus === "RELEASED_TO_HOST") {
      return NextResponse.json({
        success: false,
        error: "Escrow funds have already been released for this booking.",
      }, { status: 400 });
    }

    const companionFee = Number(booking.companionFee) || 499;
    const payoutRef = referenceId || `UPI-PAY-${Date.now().toString().slice(-8)}`;

    // Update booking escrow status
    const updated = await prisma.booking.update({
      where: { id: bookingId },
      data: {
        escrowStatus: "RELEASED_TO_HOST",
      },
    });

    // Create payout transaction record
    if (booking.companion.user?.id) {
      try {
        await prisma.transaction.create({
          data: {
            userId: booking.companion.user.id,
            bookingId: booking.id,
            type: "HOST_PAYOUT",
            amount: companionFee,
            feeAmount: 0,
            netAmount: companionFee,
            gateway: "CASHFREE",
            gatewayTransactionId: payoutRef,
            recipientUpiId: booking.companion.upiId || "upi@bank",
            status: "SUCCESS",
          },
        });
      } catch (txErr) {
        console.error("[PAYOUT TRANSACTION CREATION WARNING]:", txErr);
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
            action: "HOST_PAYOUT_RELEASE",
            targetEntity: "Booking",
            targetId: bookingId,
            details: {
              bookingNumber: booking.bookingNumber,
              companionName: booking.companion.displayName,
              companionFee,
              upiId: booking.companion.upiId,
              payoutRef,
            },
          },
        });
      }
    } catch (auditErr) {
      console.error("[AUDIT LOG ERROR]:", auditErr);
    }

    return NextResponse.json({
      success: true,
      message: `₹${companionFee} has been marked as released to ${booking.companion.displayName} (Ref: ${payoutRef}).`,
      booking: updated,
    });
  } catch (err: any) {
    console.error("[ADMIN PAYOUT RELEASE ERROR]:", err);
    return NextResponse.json({ success: false, error: err.message || "Failed to release payout." }, { status: 500 });
  }
}
