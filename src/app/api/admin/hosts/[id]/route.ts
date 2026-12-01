import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { HostLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin/auth";
import { writeAdminAuditLog } from "@/lib/admin/audit";
import { isValidUpiId } from "@/lib/razorpay";
import { getHostWalletSummary } from "@/lib/payouts";

const ALLOWED_HOST_LEVELS = new Set<HostLevel>(["NEW", "RISING", "TOP"]);

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: { id: string } }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const companionId = context.params.id;
  try {
    const companion = await prisma.companion.findUnique({
      where: { id: companionId },
      include: {
        city: { select: { id: true, name: true, slug: true } },
        user: {
          select: {
            id: true,
            name: true,
            phone: true,
            email: true,
            isSeeded: true,
            isSuspended: true,
            isKycVerified: true,
            lastActiveAt: true,
            walletBalance: true,
            coinBalance: true,
            createdAt: true,
          },
        },
        bookings: {
          where: {
            NOT: { bookingNumber: { startsWith: "CMP-SEED-" } },
          },
          orderBy: { createdAt: "desc" },
          take: 10,
          select: {
            id: true,
            bookingNumber: true,
            status: true,
            escrowStatus: true,
            scheduledDate: true,
            totalAmount: true,
            companionFee: true,
            member: { select: { name: true, phone: true } },
            activity: { select: { title: true } },
          },
        },
        reviewsReceived: {
          orderBy: { createdAt: "desc" },
          take: 10,
          select: {
            id: true,
            score: true,
            comment: true,
            createdAt: true,
            member: { select: { name: true } },
          },
        },
      },
    });

    if (!companion) {
      return NextResponse.json({ success: false, error: "Host not found." }, { status: 404 });
    }

    const walletSummary = await getHostWalletSummary(companion.userId);

    return NextResponse.json({
      success: true,
      host: {
        id: companion.id,
        userId: companion.userId,
        displayName: companion.displayName,
        maskedName: companion.maskedName,
        age: companion.age,
        gender: companion.gender || "female",
        avatarUrl: companion.avatarUrl,
        cityId: companion.cityId,
        cityName: companion.city.name,
        locality: companion.locality,
        bio: companion.bio,
        spokenLanguages: companion.spokenLanguages,
        acceptedActivities: companion.acceptedActivities,
        availabilitySlots: companion.availabilitySlots,
        preferredVenues: companion.preferredVenues,
        hourlyRate: Number(companion.hourlyRate),
        hostLevel: companion.hostLevel,
        hostPackTier: companion.hostPackTier,
        completedMeetups: companion.completedMeetups,
        photoVerified: companion.photoVerified,
        ratingAverage: Number(companion.ratingAverage),
        totalReviews: companion.totalReviews,
        isAvailable: companion.isAvailable,
        upiId: companion.upiId,
        upiVerified: companion.upiVerified,
        isSeeded: companion.user.isSeeded,
        isSuspended: companion.user.isSuspended,
        isKycVerified: companion.user.isKycVerified,
        lastActiveAt: companion.user.lastActiveAt ? companion.user.lastActiveAt.toISOString() : null,
        createdAt: companion.createdAt.toISOString(),
        phone: companion.user.phone,
        email: companion.user.email,
        walletBalance: walletSummary.walletBalance,
        withdrawableBalance: walletSummary.withdrawableBalance,
        pendingSettlementBalance: walletSummary.pendingSettlementBalance,
        nextUnlockAt: walletSummary.nextUnlockAt,
        coinBalance: companion.user.coinBalance,
        recentBookings: companion.bookings.map((b) => ({
          id: b.id,
          bookingNumber: b.bookingNumber,
          status: b.status,
          escrowStatus: b.escrowStatus,
          scheduledDate: b.scheduledDate.toISOString(),
          totalAmount: Number(b.totalAmount),
          companionFee: Number(b.companionFee),
          memberName: b.member.name || b.member.phone || "Member",
          activityTitle: b.activity.title,
        })),
        reviews: companion.reviewsReceived.map((r) => ({
          id: r.id,
          score: r.score,
          comment: r.comment,
          createdAt: r.createdAt.toISOString(),
          memberName: r.member.name || "Member",
        })),
      },
    });
  } catch (err) {
    console.error("[ADMIN_HOST_GET_ERROR]", err);
    return NextResponse.json({ success: false, error: "Failed to load host details." }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: { id: string } }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const companionId = context.params.id;
  try {
    const existing = await prisma.companion.findUnique({
      where: { id: companionId },
      select: { id: true, userId: true, upiId: true, displayName: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Companion profile not found." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const updateData: Record<string, unknown> = {};
    const userUpdates: Record<string, unknown> = {};

    if (typeof body.displayName === "string" && body.displayName.trim().length >= 2) {
      updateData.displayName = body.displayName.trim();
    }

    if (body.age !== undefined) {
      const age = Math.round(Number(body.age));
      if (Number.isFinite(age) && age >= 18 && age <= 75) {
        updateData.age = age;
      }
    }

    if (typeof body.gender === "string" && ["female", "male", "non-binary", "other"].includes(body.gender.toLowerCase())) {
      updateData.gender = body.gender.toLowerCase();
      userUpdates.gender = body.gender.toLowerCase();
    }

    if (body.hourlyRate !== undefined) {
      const rate = Math.round(Number(body.hourlyRate));
      if (!Number.isFinite(rate) || rate < 199 || rate > 9999) {
        return NextResponse.json(
          { success: false, error: "Hourly rate must be between ₹199 and ₹9,999." },
          { status: 400 }
        );
      }
      updateData.hourlyRate = rate;
    }

    if (typeof body.isAvailable === "boolean") {
      updateData.isAvailable = body.isAvailable;
    }

    if (typeof body.photoVerified === "boolean") {
      updateData.photoVerified = body.photoVerified;
    }

    if (body.clearAvatar === true) {
      updateData.avatarUrl = "";
      updateData.blurredAvatarUrl = "";
      updateData.photoVerified = false;
      userUpdates.avatarUrl = null;
    }

    if (typeof body.hostLevel === "string" && ALLOWED_HOST_LEVELS.has(body.hostLevel as HostLevel)) {
      updateData.hostLevel = body.hostLevel;
    }

    if (typeof body.bio === "string" && body.bio.trim().length >= 10) {
      updateData.bio = body.bio.trim();
      updateData.shortBio = body.bio.trim().slice(0, 96);
    }

    if (typeof body.locality === "string") {
      updateData.locality = body.locality.trim() || null;
      userUpdates.area = body.locality.trim() || null;
    }

    if (Array.isArray(body.spokenLanguages)) {
      updateData.spokenLanguages = body.spokenLanguages.map((s: unknown) => String(s).trim()).filter(Boolean);
    }

    if (Array.isArray(body.acceptedActivities)) {
      updateData.acceptedActivities = body.acceptedActivities.map((s: unknown) => String(s).trim()).filter(Boolean);
    }

    if (typeof body.cityId === "string" && body.cityId.trim()) {
      const cityExists = await prisma.city.findUnique({
        where: { id: body.cityId.trim() },
        select: { id: true, slug: true },
      });
      if (!cityExists) {
        return NextResponse.json({ success: false, error: "Selected city not found." }, { status: 400 });
      }
      updateData.cityId = cityExists.id;
      userUpdates.city = cityExists.slug;
    }

    if (body.upiId !== undefined) {
      const cleanUpi = typeof body.upiId === "string" ? body.upiId.trim() : "";
      if (cleanUpi) {
        if (!isValidUpiId(cleanUpi)) {
          return NextResponse.json(
            { success: false, error: "Enter a valid UPI ID (e.g. name@okaxis)." },
            { status: 400 }
          );
        }
        if (cleanUpi !== existing.upiId) {
          updateData.upiId = cleanUpi;
          updateData.upiVerified = false;
          updateData.razorpayContactId = null;
          updateData.razorpayFundAccountId = null;
        }
      } else {
        updateData.upiId = null;
        updateData.upiVerified = false;
        updateData.razorpayContactId = null;
        updateData.razorpayFundAccountId = null;
      }
    }

    if (typeof body.isSuspended === "boolean") {
      userUpdates.isSuspended = body.isSuspended;
      if (body.isSuspended) {
        updateData.isAvailable = false;
      }
    }

    if (Object.keys(updateData).length === 0 && Object.keys(userUpdates).length === 0) {
      return NextResponse.json(
        { success: false, error: "No valid fields supplied to update." },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (Object.keys(userUpdates).length > 0) {
        await tx.user.update({
          where: { id: existing.userId },
          data: userUpdates,
        });
      }
      return tx.companion.update({
        where: { id: companionId },
        data: updateData,
        include: {
          city: { select: { name: true } },
          user: { select: { isSuspended: true } },
        },
      });
    });

    await writeAdminAuditLog({
      adminEmail: auth.session.email,
      action: "HOST_UPDATED",
      targetType: "Companion",
      targetId: companionId,
      details: { ...updateData, ...userUpdates },
    });

    revalidatePath("/admin");
    revalidatePath("/admin/hosts");
    revalidatePath("/admin/users");
    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath(`/companions/${companionId}`);
    revalidatePath(`/companion/${companionId}`);

    return NextResponse.json({
      success: true,
      host: {
        id: updated.id,
        displayName: updated.displayName,
        age: updated.age,
        gender: updated.gender || "female",
        avatarUrl: updated.avatarUrl,
        cityId: updated.cityId,
        cityName: updated.city.name,
        locality: updated.locality,
        bio: updated.bio,
        spokenLanguages: updated.spokenLanguages,
        acceptedActivities: updated.acceptedActivities,
        hourlyRate: Number(updated.hourlyRate),
        isAvailable: updated.isAvailable,
        photoVerified: updated.photoVerified,
        hostLevel: updated.hostLevel,
        upiId: updated.upiId,
        isSuspended: updated.user.isSuspended,
      },
    });
  } catch (err) {
    console.error("[ADMIN_HOST_PATCH_ERROR]", err);
    return NextResponse.json(
      { success: false, error: "Failed to update companion profile." },
      { status: 500 }
    );
  }
}
