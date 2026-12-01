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
    const name = String(body.name || "").trim();
    const state = String(body.state || "").trim() || "India";
    if (name.length < 2) {
      return NextResponse.json({ success: false, error: "City name is required." }, { status: 400 });
    }

    const slug = (String(body.slug || "").trim() || name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const city = await prisma.city.create({
      data: {
        name,
        slug,
        state,
        isActive: body.isActive !== false,
      },
    });

    await writeAdminAuditLog({
      adminEmail: auth.session.email,
      action: "CITY_CREATED",
      targetType: "City",
      targetId: city.id,
      details: { name: city.name, slug: city.slug, state: city.state },
    });

    revalidatePath("/admin");
    revalidatePath("/admin/settings");
    revalidatePath("/");
    revalidatePath("/explore");

    return NextResponse.json({ success: true, city });
  } catch (err) {
    console.error("[ADMIN_CITY_POST_ERROR]", err);
    return NextResponse.json(
      { success: false, error: "Could not create city (check duplicate slug)." },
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
      return NextResponse.json({ success: false, error: "City ID is required." }, { status: 400 });
    }

    const updateData: Record<string, unknown> = {};
    if (typeof body.isActive === "boolean") updateData.isActive = body.isActive;
    if (typeof body.name === "string" && body.name.trim()) updateData.name = body.name.trim();
    if (typeof body.state === "string" && body.state.trim()) updateData.state = body.state.trim();

    const city = await prisma.city.update({
      where: { id },
      data: updateData,
    });

    await writeAdminAuditLog({
      adminEmail: auth.session.email,
      action: "CITY_UPDATED",
      targetType: "City",
      targetId: city.id,
      details: updateData,
    });

    revalidatePath("/admin");
    revalidatePath("/admin/settings");
    revalidatePath("/");
    revalidatePath("/explore");

    return NextResponse.json({ success: true, city });
  } catch (err) {
    console.error("[ADMIN_CITY_PATCH_ERROR]", err);
    return NextResponse.json({ success: false, error: "Failed to update city." }, { status: 500 });
  }
}
