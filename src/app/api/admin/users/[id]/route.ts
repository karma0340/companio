import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { CoinTransactionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin/auth";
import { writeAdminAuditLog } from "@/lib/admin/audit";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: { id: string } }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const userId = context.params.id;
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        companion: {
          select: {
            id: true,
            displayName: true,
            hourlyRate: true,
            isAvailable: true,
            completedMeetups: true,
            city: { select: { name: true } },
          },
        },
        passes: {
          orderBy: { createdAt: "desc" },
          take: 5,
        },
        memberBookings: {
          where: { NOT: { bookingNumber: { startsWith: "CMP-SEED-" } } },
          orderBy: { createdAt: "desc" },
          take: 10,
          select: {
            id: true,
            bookingNumber: true,
            status: true,
            totalAmount: true,
            scheduledDate: true,
            companion: { select: { displayName: true } },
            activity: { select: { title: true } },
          },
        },
        coinTransactions: {
          orderBy: { createdAt: "desc" },
          take: 15,
        },
      },
    });

    if (!user) {
      return NextResponse.json({ success: false, error: "User not found." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name || "",
        phone: user.phone || "",
        email: user.email || "",
        role: user.role,
        gender: user.gender || "",
        city: user.city || "",
        area: user.area || "",
        bio: user.bio || "",
        emergencyContact: user.emergencyContact || "",
        coinBalance: user.coinBalance,
        walletBalance: Number(user.walletBalance),
        activePassTier: user.activePassTier,
        referralCode: user.referralCode,
        isKycVerified: user.isKycVerified,
        isSuspended: user.isSuspended,
        isSeeded: user.isSeeded,
        onboardingCompleted: user.onboardingCompleted,
        lastActiveAt: user.lastActiveAt ? user.lastActiveAt.toISOString() : null,
        createdAt: user.createdAt.toISOString(),
        companion: user.companion
          ? {
              id: user.companion.id,
              displayName: user.companion.displayName,
              hourlyRate: Number(user.companion.hourlyRate),
              isAvailable: user.companion.isAvailable,
              completedMeetups: user.companion.completedMeetups,
              cityName: user.companion.city.name,
            }
          : null,
        passes: user.passes.map((p) => ({
          id: p.id,
          tier: p.tier,
          pricePaid: Number(p.pricePaid),
          status: p.status,
          validUntil: p.validUntil ? p.validUntil.toISOString() : null,
        })),
        bookings: user.memberBookings.map((b) => ({
          id: b.id,
          bookingNumber: b.bookingNumber,
          status: b.status,
          totalAmount: Number(b.totalAmount),
          scheduledDate: b.scheduledDate.toISOString(),
          hostName: b.companion.displayName,
          activityTitle: b.activity.title,
        })),
        coinTransactions: user.coinTransactions.map((ct) => ({
          id: ct.id,
          type: ct.type,
          amount: ct.amount,
          balanceAfter: ct.balanceAfter,
          description: ct.description,
          createdAt: ct.createdAt.toISOString(),
        })),
      },
    });
  } catch (err) {
    console.error("[ADMIN_USER_GET_ERROR]", err);
    return NextResponse.json({ success: false, error: "Failed to load user details." }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: { id: string } }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const userId = context.params.id;
  try {
    const existing = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, coinBalance: true, isSuspended: true, isSeeded: true, isKycVerified: true },
    });

    if (!existing) {
      return NextResponse.json({ success: false, error: "User not found." }, { status: 404 });
    }

    const body = await request.json();
    const userUpdates: Record<string, unknown> = {};

    if (typeof body.isSuspended === "boolean") {
      userUpdates.isSuspended = body.isSuspended;
    }
    if (typeof body.isSeeded === "boolean") {
      userUpdates.isSeeded = body.isSeeded;
    }
    if (typeof body.isKycVerified === "boolean") {
      userUpdates.isKycVerified = body.isKycVerified;
    }
    if (typeof body.name === "string" && body.name.trim().length >= 2) {
      userUpdates.name = body.name.trim();
    }
    if (typeof body.city === "string") {
      userUpdates.city = body.city.trim() || null;
    }
    if (typeof body.area === "string") {
      userUpdates.area = body.area.trim() || null;
    }
    if (typeof body.bio === "string") {
      userUpdates.bio = body.bio.trim() || null;
    }
    if (typeof body.gender === "string" && ["male", "female", "non-binary", "other", ""].includes(body.gender.toLowerCase())) {
      userUpdates.gender = body.gender.toLowerCase() || null;
    }
    if (typeof body.emergencyContact === "string") {
      userUpdates.emergencyContact = body.emergencyContact.trim() || null;
    }

    const coinDelta =
      body.coinDelta !== undefined ? Math.trunc(Number(body.coinDelta)) : 0;
    const coinNote =
      typeof body.coinNote === "string" && body.coinNote.trim()
        ? body.coinNote.trim()
        : "Admin manual coin adjustment";

    if (Object.keys(userUpdates).length === 0 && (!Number.isFinite(coinDelta) || coinDelta === 0)) {
      return NextResponse.json(
        { success: false, error: "No valid user changes provided." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      let nextCoinBalance = existing.coinBalance;
      if (Number.isFinite(coinDelta) && coinDelta !== 0) {
        nextCoinBalance = Math.max(0, existing.coinBalance + coinDelta);
        const appliedDelta = nextCoinBalance - existing.coinBalance;
        if (appliedDelta !== 0) {
          await tx.coinTransaction.create({
            data: {
              userId,
              type:
                appliedDelta > 0
                  ? CoinTransactionType.MEETUP_REFUND
                  : CoinTransactionType.MEETUP_PAYMENT,
              amount: appliedDelta,
              balanceAfter: nextCoinBalance,
              description: coinNote,
              referenceId: `admin_${Date.now()}`,
            },
          });
        }
      }

      if (userUpdates.isSuspended === true) {
        await tx.companion.updateMany({
          where: { userId },
          data: { isAvailable: false },
        });
      }

      return tx.user.update({
        where: { id: userId },
        data: {
          ...userUpdates,
          ...(coinDelta !== 0 ? { coinBalance: nextCoinBalance } : {}),
        },
        select: {
          id: true,
          name: true,
          city: true,
          area: true,
          coinBalance: true,
          isSuspended: true,
          isSeeded: true,
          isKycVerified: true,
        },
      });
    });

    await writeAdminAuditLog({
      adminEmail: auth.session.email,
      action: "USER_UPDATED",
      targetType: "User",
      targetId: userId,
      details: { ...userUpdates, coinDelta, coinNote },
    });

    revalidatePath("/admin");
    revalidatePath("/admin/users");
    revalidatePath("/admin/hosts");
    revalidatePath("/");
    revalidatePath("/explore");

    return NextResponse.json({ success: true, user: result });
  } catch (err) {
    console.error("[ADMIN_USER_PATCH_ERROR]", err);
    return NextResponse.json(
      { success: false, error: "Failed to update user account." },
      { status: 500 }
    );
  }
}
