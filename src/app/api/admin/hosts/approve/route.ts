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
    const { applicationId } = body;

    if (!applicationId) {
      return NextResponse.json({ success: false, error: "Application ID is required." }, { status: 400 });
    }

    const application = await prisma.hostApplication.findUnique({
      where: { id: applicationId },
    });

    if (!application) {
      return NextResponse.json({ success: false, error: "Application not found." }, { status: 404 });
    }

    // Update application to APPROVED
    const updated = await prisma.hostApplication.update({
      where: { id: applicationId },
      data: {
        screeningStatus: "APPROVED",
      },
    });

    // If an existing companion record matches this phone, ensure it is active
    try {
      const user = await prisma.user.findFirst({
        where: { phone: application.phone },
        include: { companion: true },
      });

      if (user && user.companion) {
        await prisma.companion.update({
          where: { id: user.companion.id },
          data: { isAvailable: true },
        });
      }
    } catch (compErr) {
      console.warn("[COMPANION SYNC WARNING]:", compErr);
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
            action: "HOST_APPLICATION_APPROVED",
            targetEntity: "HostApplication",
            targetId: applicationId,
            details: {
              applicantName: application.fullName,
              city: application.city,
              phone: application.phone,
              hourlyRate: Number(application.hourlyRate),
            },
          },
        });
      }
    } catch (auditErr) {
      console.error("[AUDIT LOG ERROR]:", auditErr);
    }

    return NextResponse.json({
      success: true,
      message: `Profile for ${application.fullName} approved! Companion is now live on Meetzy in ${application.city}.`,
      application: updated,
    });
  } catch (err: any) {
    console.error("[ADMIN APPROVE HOST ERROR]:", err);
    return NextResponse.json({ success: false, error: err.message || "Failed to approve application." }, { status: 500 });
  }
}
