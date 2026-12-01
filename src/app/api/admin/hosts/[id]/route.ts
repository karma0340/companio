import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { HostLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin/auth";
import { writeAdminAuditLog } from "@/lib/admin/audit";
import { isValidUpiId } from "@/lib/razorpay";

const ALLOWED_HOST_LEVELS = new Set<HostLevel>(["NEW", "RISING", "TOP"]);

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
      select: { id: true, upiId: true, displayName: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Companion profile not found." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const updateData: Record<string, unknown> = {};

    if (typeof body.displayName === "string" && body.displayName.trim().length >= 2) {
      updateData.displayName = body.displayName.trim();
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

    if (typeof body.hostLevel === "string" && ALLOWED_HOST_LEVELS.has(body.hostLevel as HostLevel)) {
      updateData.hostLevel = body.hostLevel;
    }

    if (typeof body.bio === "string" && body.bio.trim().length >= 10) {
      updateData.bio = body.bio.trim();
      updateData.shortBio = body.bio.trim().slice(0, 96);
    }

    if (typeof body.locality === "string") {
      updateData.locality = body.locality.trim() || null;
    }

    if (typeof body.cityId === "string" && body.cityId.trim()) {
      const cityExists = await prisma.city.findUnique({
        where: { id: body.cityId.trim() },
        select: { id: true },
      });
      if (!cityExists) {
        return NextResponse.json({ success: false, error: "Selected city not found." }, { status: 400 });
      }
      updateData.cityId = cityExists.id;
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

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { success: false, error: "No valid fields supplied to update." },
        { status: 400 }
      );
    }

    const updated = await prisma.companion.update({
      where: { id: companionId },
      data: updateData,
      select: {
        id: true,
        displayName: true,
        hourlyRate: true,
        isAvailable: true,
        photoVerified: true,
        hostLevel: true,
        upiId: true,
      },
    });

    await writeAdminAuditLog({
      adminEmail: auth.session.email,
      action: "HOST_UPDATED",
      targetType: "Companion",
      targetId: companionId,
      details: updateData,
    });

    revalidatePath("/admin");
    revalidatePath("/admin/hosts");
    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath(`/companions/${companionId}`);
    revalidatePath(`/companion/${companionId}`);

    return NextResponse.json({ success: true, host: updated });
  } catch (err) {
    console.error("[ADMIN_HOST_PATCH_ERROR]", err);
    return NextResponse.json(
      { success: false, error: "Failed to update companion profile." },
      { status: 500 }
    );
  }
}
