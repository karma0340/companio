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

    const now = new Date();

    const updated = await prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: "COMPLETED",
        pinVerifiedAt: booking.pinVerifiedAt || now,
        sessionStartedAt: booking.sessionStartedAt || now,
        sessionEndedAt: now,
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
            action: "BOOKING_FORCE_COMPLETE",
            targetEntity: "Booking",
            targetId: bookingId,
            details: {
              bookingNumber: booking.bookingNumber,
              reason: reason || "Manual physical meetup verification override by operator",
            },
          },
        });
      }
    } catch (auditErr) {
      console.error("[AUDIT LOG ERROR]:", auditErr);
    }

    return NextResponse.json({
      success: true,
      message: `Booking #${booking.bookingNumber} marked as Completed. Escrow cooling window started.`,
      booking: updated,
    });
  } catch (err: any) {
    console.error("[ADMIN OVERRIDE COMPLETE ERROR]:", err);
    return NextResponse.json({ success: false, error: err.message || "Failed to mark booking completed." }, { status: 500 });
  }
}
