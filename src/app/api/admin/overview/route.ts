import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin/auth";
import { getOverviewMetrics } from "@/lib/admin/overview-queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const metrics = await getOverviewMetrics();
    return NextResponse.json({ success: true, metrics });
  } catch (err) {
    console.error("[ADMIN_OVERVIEW_GET_ERROR]", err);
    return NextResponse.json(
      { success: false, error: "Failed to load admin overview metrics." },
      { status: 500 }
    );
  }
}
