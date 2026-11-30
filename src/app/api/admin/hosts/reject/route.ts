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
    const { applicationId, reason } = body;

    if (!applicationId) {
      return NextResponse.json({ success: false, error: "Application ID is required." }, { status: 400 });
    }

    const application = await prisma.hostApplication.findUnique({
      where: { id: applicationId },
    });

    if (!application) {
      return NextResponse.json({ success: false, error: "Application not found." }, { status: 404 });
    }

    // Update application to REJECTED
    const updated = await prisma.hostApplication.update({
      where: { id: applicationId },
      data: {
        screeningStatus: "REJECTED",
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
            action: "HOST_APPLICATION_REJECTED",
            targetEntity: "HostApplication",
            targetId: applicationId,
            details: {
              applicantName: application.fullName,
              city: application.city,
              phone: application.phone,
              rejectionReason: reason || "Document clarity or verification check failed",
            },
          },
        });
      }
    } catch (auditErr) {
      console.error("[AUDIT LOG ERROR]:", auditErr);
    }

    return NextResponse.json({
      success: true,
      message: `Application for ${application.fullName} marked as rejected. Re-upload request recorded.`,
      application: updated,
    });
  } catch (err: any) {
    console.error("[ADMIN REJECT HOST ERROR]:", err);
    return NextResponse.json({ success: false, error: err.message || "Failed to reject application." }, { status: 500 });
  }
}
