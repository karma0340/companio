import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin/auth";
import { writeAdminAuditLog } from "@/lib/admin/audit";
import { completeSession, refundEscrowPaymentIfNeeded } from "@/lib/bookings";

export async function POST(
  request: NextRequest,
  context: { params: { id: string } }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const bookingId = context.params.id;
  try {
    const body = await request.json();
    const action = String(body.action || "");
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      select: {
        id: true,
        bookingNumber: true,
        memberId: true,
        totalAmount: true,
        razorpayPaymentId: true,
        status: true,
        escrowStatus: true,
      },
    });

    if (!booking) {
      return NextResponse.json(
        { success: false, error: "Booking not found." },
        { status: 404 }
      );
    }

    if (action === "force_complete") {
      if (booking.status === "CANCELLED") {
        return NextResponse.json(
          { success: false, error: "Cannot force-complete an already cancelled booking." },
          { status: 400 }
        );
      }

      if (booking.status === "PENDING_ACCEPTANCE") {
        await prisma.booking.update({
          where: { id: booking.id },
          data: { status: "CONFIRMED" },
        });
      }

      const result = await completeSession(booking.id);
      if (!result.success) {
        return NextResponse.json(
          { success: false, error: result.error || "Could not complete booking." },
          { status: 400 }
        );
      }

      await writeAdminAuditLog({
        adminEmail: auth.session.email,
        action: "BOOKING_FORCE_COMPLETED",
        targetType: "Booking",
        targetId: booking.id,
        details: { bookingNumber: booking.bookingNumber, reason },
      });

      revalidatePath("/admin");
      revalidatePath("/admin/bookings");
      revalidatePath("/admin/payouts");
      revalidatePath("/bookings");
      revalidatePath("/companion/dashboard");

      return NextResponse.json({
        success: true,
        message: "Booking completed and host 70% escrow share credited.",
      });
    }

    if (action === "cancel_refund") {
      if (booking.escrowStatus === "REFUNDED_TO_MEMBER") {
        return NextResponse.json(
          { success: false, error: "Booking escrow has already been refunded." },
          { status: 400 }
        );
      }

      const rawPercent = Number(body.refundPercent);
      const refundPercent = Number.isFinite(rawPercent)
        ? Math.min(1, Math.max(0, rawPercent))
        : 1;

      const refundRes = await refundEscrowPaymentIfNeeded({
        bookingId: booking.id,
        memberId: booking.memberId,
        totalAmount: Number(booking.totalAmount),
        bookingNumber: booking.bookingNumber,
        razorpayPaymentId: booking.razorpayPaymentId,
        reason: reason || "Admin Override Refund",
        refundPercent,
      });

      await prisma.booking.update({
        where: { id: booking.id },
        data: {
          status: "CANCELLED",
          escrowStatus: "REFUNDED_TO_MEMBER",
        },
      });

      await writeAdminAuditLog({
        adminEmail: auth.session.email,
        action: "BOOKING_CANCEL_REFUNDED",
        targetType: "Booking",
        targetId: booking.id,
        details: {
          bookingNumber: booking.bookingNumber,
          refundPercent,
          refundAmount: refundRes.refundAmount,
          via: refundRes.via || "NONE",
          reason,
        },
      });

      revalidatePath("/admin");
      revalidatePath("/admin/bookings");
      revalidatePath("/admin/transactions");
      revalidatePath("/bookings");

      return NextResponse.json({
        success: true,
        refunded: refundRes.refunded,
        refundAmount: refundRes.refundAmount,
        message: `Booking cancelled and ₹${refundRes.refundAmount} processed via ${refundRes.via || "ledger"}.`,
      });
    }

    if (action === "mark_disputed") {
      await prisma.booking.update({
        where: { id: booking.id },
        data: { escrowStatus: "DISPUTED" },
      });

      await writeAdminAuditLog({
        adminEmail: auth.session.email,
        action: "BOOKING_MARKED_DISPUTED",
        targetType: "Booking",
        targetId: booking.id,
        details: { bookingNumber: booking.bookingNumber, reason },
      });

      return NextResponse.json({
        success: true,
        message: "Booking escrow flagged as DISPUTED.",
      });
    }

    return NextResponse.json(
      { success: false, error: "Unsupported booking action." },
      { status: 400 }
    );
  } catch (err) {
    console.error("[ADMIN_BOOKING_ACTION_ERROR]", err);
    return NextResponse.json(
      { success: false, error: "Failed to execute booking override." },
      { status: 500 }
    );
  }
}
