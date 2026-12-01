import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { SafetyAlertStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin/auth";
import { writeAdminAuditLog } from "@/lib/admin/audit";

const VALID_ALERT_STATUSES = new Set<SafetyAlertStatus>([
  "ACTIVE",
  "INVESTIGATING",
  "RESOLVED",
  "FALSE_ALARM",
]);

export async function PATCH(
  request: NextRequest,
  context: { params: { id: string } }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const alertId = context.params.id;
  try {
    const body = await request.json();
    const status = String(body.status || "").toUpperCase() as SafetyAlertStatus;

    if (!VALID_ALERT_STATUSES.has(status)) {
      return NextResponse.json(
        { success: false, error: "Invalid safety alert status." },
        { status: 400 }
      );
    }

    const updated = await prisma.safetyAlert.update({
      where: { id: alertId },
      data: {
        status,
        resolvedAt:
          status === "RESOLVED" || status === "FALSE_ALARM" ? new Date() : null,
      },
    });

    await writeAdminAuditLog({
      adminEmail: auth.session.email,
      action: "SAFETY_ALERT_UPDATED",
      targetType: "SafetyAlert",
      targetId: alertId,
      details: { status },
    });

    revalidatePath("/admin");
    revalidatePath("/admin/safety");

    return NextResponse.json({ success: true, alert: updated });
  } catch (err) {
    console.error("[ADMIN_SAFETY_ALERT_PATCH_ERROR]", err);
    return NextResponse.json(
      { success: false, error: "Failed to update safety alert." },
      { status: 500 }
    );
  }
}
