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
    const { bookingId, reason } = body;

    if (!bookingId) {
      return NextResponse.json({ success: false, error: "Booking ID is required." }, { status: 400 });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
    });

    if (!booking) {
      return NextResponse.json({ success: false, error: "Booking not found." }, { status: 404 });
    }

    // Update booking to CANCELLED and escrow to REFUNDED_TO_MEMBER
    const updated = await prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: "CANCELLED",
        escrowStatus: "REFUNDED_TO_MEMBER",
      },
    });

    // Record Audit Log if an active admin profile exists
    try {
      const adminProfile = await prisma.adminProfile.findFirst({
        where: { isActive: true },
      });

      if (adminProfile) {
        await prisma.adminAuditLog.create({
          data: {
            adminProfileId: adminProfile.id,
            action: "BOOKING_REFUND_OVERRIDE",
            targetEntity: "Booking",
            targetId: bookingId,
            details: {
              bookingNumber: booking.bookingNumber,
              refundAmount: Number(booking.totalAmount),
              reason: reason || "Operator manual cancellation and full refund",
            },
          },
        });
      }
    } catch (auditErr) {
      console.error("[AUDIT LOG ERROR]:", auditErr);
    }

    return NextResponse.json({
      success: true,
      message: `Booking #${booking.bookingNumber} was cancelled and ₹${Number(booking.totalAmount)} refund initiated.`,
      booking: updated,
    });
  } catch (err: any) {
    console.error("[ADMIN REFUND ERROR]:", err);
    return NextResponse.json({ success: false, error: err.message || "Failed to process refund." }, { status: 500 });
  }
}
