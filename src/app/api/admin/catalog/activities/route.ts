import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin/auth";
import { writeAdminAuditLog } from "@/lib/admin/audit";

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const suggestedDuration = Math.max(1, Math.min(8, Math.round(Number(body.suggestedDuration) || 2)));

    if (title.length < 2) {
      return NextResponse.json(
        { success: false, error: "Activity title is required." },
        { status: 400 }
      );
    }

    const slug = (String(body.slug || "").trim() || title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const activity = await prisma.activity.create({
      data: {
        title,
        slug,
        description: description || `${title} meetup session.`,
        suggestedDuration,
        icon: String(body.icon || "").trim() || "coffee",
      },
    });

    await writeAdminAuditLog({
      adminEmail: auth.session.email,
      action: "ACTIVITY_CREATED",
      targetType: "Activity",
      targetId: activity.id,
      details: { title: activity.title, slug: activity.slug, suggestedDuration },
    });

    revalidatePath("/admin/settings");
    revalidatePath("/");
    revalidatePath("/explore");

    return NextResponse.json({ success: true, activity });
  } catch (err) {
    console.error("[ADMIN_ACTIVITY_POST_ERROR]", err);
    return NextResponse.json(
      { success: false, error: "Could not create activity (check duplicate slug)." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const id = String(body.id || "").trim();
    if (!id) {
      return NextResponse.json({ success: false, error: "Activity ID is required." }, { status: 400 });
    }

    const updateData: Record<string, unknown> = {};
    if (typeof body.title === "string" && body.title.trim()) {
      updateData.title = body.title.trim();
    }
    if (typeof body.description === "string" && body.description.trim()) {
      updateData.description = body.description.trim();
    }
    if (body.suggestedDuration !== undefined) {
      updateData.suggestedDuration = Math.max(1, Math.min(8, Math.round(Number(body.suggestedDuration) || 2)));
    }

    const activity = await prisma.activity.update({
      where: { id },
      data: updateData,
    });

    await writeAdminAuditLog({
      adminEmail: auth.session.email,
      action: "ACTIVITY_UPDATED",
      targetType: "Activity",
      targetId: activity.id,
      details: updateData,
    });

    revalidatePath("/admin/settings");
    revalidatePath("/");
    revalidatePath("/explore");

    return NextResponse.json({ success: true, activity });
  } catch (err) {
    console.error("[ADMIN_ACTIVITY_PATCH_ERROR]", err);
    return NextResponse.json(
      { success: false, error: "Failed to update activity." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const id = new URL(request.url).searchParams.get("id")?.trim() || "";
    if (!id) {
      return NextResponse.json({ success: false, error: "Activity ID is required." }, { status: 400 });
    }

    const existing = await prisma.activity.findUnique({
      where: { id },
      include: { _count: { select: { bookings: true } } },
    });
    if (!existing) {
      return NextResponse.json({ success: false, error: "Activity not found." }, { status: 404 });
    }
    if (existing._count.bookings > 0) {
      return NextResponse.json(
        { success: false, error: "Cannot delete an activity that already has bookings." },
        { status: 400 }
      );
    }

    await prisma.activity.delete({ where: { id } });

    await writeAdminAuditLog({
      adminEmail: auth.session.email,
      action: "ACTIVITY_DELETED",
      targetType: "Activity",
      targetId: id,
      details: { title: existing.title },
    });

    revalidatePath("/admin/settings");
    revalidatePath("/");
    revalidatePath("/explore");

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[ADMIN_ACTIVITY_DELETE_ERROR]", err);
    return NextResponse.json(
      { success: false, error: "Failed to delete activity." },
      { status: 500 }
    );
  }
}
