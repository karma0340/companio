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
    const { companionId, isAvailable } = body;

    if (!companionId) {
      return NextResponse.json({ success: false, error: "Companion ID is required." }, { status: 400 });
    }

    const companion = await prisma.companion.findUnique({
      where: { id: companionId },
    });

    if (!companion) {
      return NextResponse.json({ success: false, error: "Companion not found." }, { status: 404 });
    }

    const nextAvailableState = typeof isAvailable === "boolean" ? isAvailable : !companion.isAvailable;

    const updated = await prisma.companion.update({
      where: { id: companionId },
      data: {
        isAvailable: nextAvailableState,
      },
    });

    // Record Audit Log
    try {
      const adminProfile = await prisma.adminProfile.findFirst({
        where: { isActive: true },
      });

      if (adminProfile) {
        await prisma.adminAuditLog.create({
          data: {
            adminProfileId: adminProfile.id,
            action: nextAvailableState ? "COMPANION_SET_ONLINE" : "COMPANION_SET_OFFLINE",
            targetEntity: "Companion",
            targetId: companionId,
            details: {
              companionName: companion.displayName,
              previousState: companion.isAvailable,
              newState: nextAvailableState,
            },
          },
        });
      }
    } catch (auditErr) {
      console.error("[AUDIT LOG ERROR]:", auditErr);
    }

    return NextResponse.json({
      success: true,
      isAvailable: updated.isAvailable,
      message: `${companion.displayName} is now ${updated.isAvailable ? "Live & Online" : "Paused / Offline"}.`,
    });
  } catch (err: any) {
    console.error("[ADMIN TOGGLE AVAILABILITY ERROR]:", err);
    return NextResponse.json({ success: false, error: err.message || "Failed to update availability." }, { status: 500 });
  }
}
