import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin/auth";
import { writeAdminAuditLog } from "@/lib/admin/audit";

export async function POST(
  request: NextRequest,
  context: { params: { id: string } }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const appId = context.params.id;
  try {
    const body = await request.json();
    const decision = String(body.decision || "").toUpperCase();
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";

    if (decision !== "APPROVE" && decision !== "REJECT") {
      return NextResponse.json(
        { success: false, error: "Decision must be APPROVE or REJECT." },
        { status: 400 }
      );
    }

    const app = await prisma.hostApplication.findUnique({ where: { id: appId } });
    if (!app) {
      return NextResponse.json(
        { success: false, error: "Host application not found." },
        { status: 404 }
      );
    }

    if (decision === "REJECT") {
      await prisma.hostApplication.update({
        where: { id: appId },
        data: { screeningStatus: "REJECTED" },
      });

      await writeAdminAuditLog({
        adminEmail: auth.session.email,
        action: "HOST_APPLICATION_REJECTED",
        targetType: "HostApplication",
        targetId: appId,
        details: { fullName: app.fullName, phone: app.phone, reason },
      });

      return NextResponse.json({ success: true, status: "REJECTED" });
    }

    // APPROVE flow: resolve city & user, upsert companion profile
    const citySlug = app.city.toLowerCase().trim().replace(/\s+/g, "-");
    let cityRecord = await prisma.city.findFirst({
      where: {
        OR: [{ slug: citySlug }, { name: { equals: app.city.trim(), mode: "insensitive" } }],
      },
    });
    if (!cityRecord) {
      cityRecord = await prisma.city.create({
        data: {
          name: app.city.trim().charAt(0).toUpperCase() + app.city.trim().slice(1),
          slug: citySlug,
          state: "India",
          isActive: true,
        },
      });
    }

    let userRecord = await prisma.user.findUnique({
      where: { phone: app.phone },
      include: { companion: true },
    });

    if (!userRecord) {
      userRecord = await prisma.user.create({
        data: {
          phone: app.phone,
          name: app.fullName,
          role: "COMPANION",
          isKycVerified: true,
          onboardingCompleted: true,
          city: cityRecord.slug,
          area: app.locality,
        },
        include: { companion: true },
      });
    } else {
      await prisma.user.update({
        where: { id: userRecord.id },
        data: {
          role: "COMPANION",
          isKycVerified: true,
          onboardingCompleted: true,
          name: userRecord.name || app.fullName,
        },
      });
    }

    const firstName = app.fullName.trim().split(" ")[0] || "Host";
    const lastChar = app.fullName.trim().split(" ").slice(-1)[0]?.charAt(0) || "H";
    const maskedName = `${firstName} ${lastChar}***`;
    const safeRate = Math.min(
      9999,
      Math.max(199, Math.round(Number(body.hourlyRate) || Number(app.hourlyRate) || 499))
    );

    const companion = await prisma.companion.upsert({
      where: { userId: userRecord.id },
      update: {
        cityId: cityRecord.id,
        locality: app.locality,
        hourlyRate: safeRate,
        hostPackTier: app.packTier,
        upiId: app.upiId || undefined,
        isAvailable: true,
      },
      create: {
        userId: userRecord.id,
        displayName: firstName,
        maskedName,
        age: 24,
        gender: userRecord.gender || "female",
        avatarUrl: userRecord.avatarUrl || "",
        blurredAvatarUrl: userRecord.avatarUrl || "",
        cityId: cityRecord.id,
        locality: app.locality,
        bio:
          userRecord.bio ||
          `Verified Meetzy Club social host in ${cityRecord.name}. Happy to host coffee chats, city walks, and casual meetups.`,
        shortBio: `Verified host in ${cityRecord.name}.`,
        hourlyRate: safeRate,
        spokenLanguages: ["English", "Hindi"],
        acceptedActivities: ["Coffee & Conversation", "City Walks"],
        availabilitySlots:
          app.availabilitySlots.length > 0
            ? app.availabilitySlots
            : ["Weekdays (Mon-Fri)", "Weekends (Sat-Sun)"],
        preferredVenues:
          app.preferredVenues.length > 0 ? app.preferredVenues : ["Artisan Coffee Shops"],
        hostPackTier: app.packTier,
        upiId: app.upiId,
        photoVerified: Boolean(userRecord.avatarUrl),
        isAvailable: true,
      },
    });

    await prisma.hostApplication.update({
      where: { id: appId },
      data: { screeningStatus: "APPROVED" },
    });

    await writeAdminAuditLog({
      adminEmail: auth.session.email,
      action: "HOST_APPLICATION_APPROVED",
      targetType: "HostApplication",
      targetId: appId,
      details: {
        companionId: companion.id,
        fullName: app.fullName,
        city: cityRecord.name,
        hourlyRate: safeRate,
      },
    });

    revalidatePath("/admin");
    revalidatePath("/admin/hosts");
    revalidatePath("/");
    revalidatePath("/explore");

    return NextResponse.json({
      success: true,
      status: "APPROVED",
      companionId: companion.id,
    });
  } catch (err) {
    console.error("[ADMIN_HOST_APP_POST_ERROR]", err);
    return NextResponse.json(
      { success: false, error: "Failed to process host application." },
      { status: 500 }
    );
  }
}
