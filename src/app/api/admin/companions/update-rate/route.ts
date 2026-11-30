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
    const { companionId, hourlyRate, hostLevel } = body;

    if (!companionId) {
      return NextResponse.json({ success: false, error: "Companion ID is required." }, { status: 400 });
    }

    const companion = await prisma.companion.findUnique({
      where: { id: companionId },
    });

    if (!companion) {
      return NextResponse.json({ success: false, error: "Companion not found." }, { status: 404 });
    }

    const rateNum = Number(hourlyRate);
    if (isNaN(rateNum) || rateNum < 199 || rateNum > 5000) {
      return NextResponse.json({ success: false, error: "Hourly rate must be between ₹199 and ₹5000." }, { status: 400 });
    }

    const updateData: any = {
      hourlyRate: rateNum,
    };

    if (hostLevel && ["NEW", "VERIFIED", "TOP_RATED", "SUPER_HOST"].includes(hostLevel)) {
      updateData.hostLevel = hostLevel;
    }

    const updated = await prisma.companion.update({
      where: { id: companionId },
      data: updateData,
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
            action: "COMPANION_RATE_UPDATED",
            targetEntity: "Companion",
            targetId: companionId,
            details: {
              companionName: companion.displayName,
              previousRate: Number(companion.hourlyRate),
              newRate: rateNum,
              hostLevel: updated.hostLevel,
            },
          },
        });
      }
    } catch (auditErr) {
      console.error("[AUDIT LOG ERROR]:", auditErr);
    }

    return NextResponse.json({
      success: true,
      message: `Hourly rate for ${companion.displayName} updated to ₹${rateNum}/hr.`,
      companion: updated,
    });
  } catch (err: any) {
    console.error("[ADMIN UPDATE RATE ERROR]:", err);
    return NextResponse.json({ success: false, error: err.message || "Failed to update companion rate." }, { status: 500 });
  }
}
