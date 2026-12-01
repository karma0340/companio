import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin/auth";
import { writeAdminAuditLog } from "@/lib/admin/audit";

export async function DELETE(
  _request: NextRequest,
  context: { params: { id: string } }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const reviewId = context.params.id;
  try {
    const existing = await prisma.reviewRating.findUnique({
      where: { id: reviewId },
      select: { id: true, companionId: true, score: true, comment: true },
    });

    if (!existing) {
      return NextResponse.json({ success: false, error: "Review not found." }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.reviewRating.delete({ where: { id: reviewId } });
      const remaining = await tx.reviewRating.aggregate({
        where: { companionId: existing.companionId },
        _avg: { score: true },
        _count: { id: true },
      });

      await tx.companion.update({
        where: { id: existing.companionId },
        data: {
          totalReviews: remaining._count.id,
          ratingAverage:
            remaining._count.id > 0
              ? Math.round((remaining._avg.score || 5) * 10) / 10
              : 5.0,
        },
      });
    });

    await writeAdminAuditLog({
      adminEmail: auth.session.email,
      action: "REVIEW_DELETED",
      targetType: "ReviewRating",
      targetId: reviewId,
      details: { companionId: existing.companionId, score: existing.score },
    });

    revalidatePath("/admin/safety");
    revalidatePath("/admin/hosts");
    revalidatePath(`/companions/${existing.companionId}`);
    revalidatePath(`/companion/${existing.companionId}`);
    revalidatePath("/explore");

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[ADMIN_REVIEW_DELETE_ERROR]", err);
    return NextResponse.json(
      { success: false, error: "Failed to delete review." },
      { status: 500 }
    );
  }
}
