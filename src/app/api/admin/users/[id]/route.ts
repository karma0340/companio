import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { CoinTransactionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin/auth";
import { writeAdminAuditLog } from "@/lib/admin/audit";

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
    const userUpdates: Record<string, boolean> = {};

    if (typeof body.isSuspended === "boolean") {
      userUpdates.isSuspended = body.isSuspended;
    }
    if (typeof body.isSeeded === "boolean") {
      userUpdates.isSeeded = body.isSeeded;
    }
    if (typeof body.isKycVerified === "boolean") {
      userUpdates.isKycVerified = body.isKycVerified;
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
