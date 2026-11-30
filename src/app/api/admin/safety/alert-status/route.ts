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
    const { alertId, status, notes } = body;

    if (!alertId || !status) {
      return NextResponse.json({ success: false, error: "Alert ID and target status are required." }, { status: 400 });
    }

    const validStatuses = ["ACTIVE", "INVESTIGATING", "RESOLVED", "FALSE_ALARM"];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ success: false, error: "Invalid safety alert status." }, { status: 400 });
    }

    const alert = await prisma.safetyAlert.findUnique({
      where: { id: alertId },
      include: {
        booking: true,
        triggeredBy: true,
      },
    });

    if (!alert) {
      return NextResponse.json({ success: false, error: "Safety Alert not found." }, { status: 404 });
    }

    const isResolution = status === "RESOLVED" || status === "FALSE_ALARM";

    const updated = await prisma.safetyAlert.update({
      where: { id: alertId },
      data: {
        status,
        resolvedAt: isResolution ? new Date() : null,
      },
    });

    // Record Admin Audit Log
    try {
      const adminProfile = await prisma.adminProfile.findFirst({
        where: { isActive: true },
      });

      if (adminProfile) {
        await prisma.adminAuditLog.create({
          data: {
            adminProfileId: adminProfile.id,
            action: "SAFETY_ALERT_STATUS_UPDATE",
            targetEntity: "SafetyAlert",
            targetId: alertId,
            details: {
              previousStatus: alert.status,
              newStatus: status,
              bookingNumber: alert.booking.bookingNumber,
              callerName: alert.triggeredBy.name || "Caller",
              notes: notes || `Operator changed safety incident status to ${status}`,
            },
          },
        });
      }
    } catch (auditErr) {
      console.error("[AUDIT LOG ERROR]:", auditErr);
    }

    return NextResponse.json({
      success: true,
      message: `Safety incident status updated to ${status}.`,
      alert: updated,
    });
  } catch (err: any) {
    console.error("[SAFETY ALERT UPDATE ERROR]:", err);
    return NextResponse.json({ success: false, error: err.message || "Failed to update safety alert status." }, { status: 500 });
  }
}
