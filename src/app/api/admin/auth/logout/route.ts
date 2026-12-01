import { NextResponse } from "next/server";
import { clearAdminSessionCookie, getAdminSession } from "@/lib/admin/auth";
import { writeAdminAuditLog } from "@/lib/admin/audit";

export const dynamic = "force-dynamic";

export async function POST() {
  const session = await getAdminSession();
  if (session) {
    await writeAdminAuditLog({
      adminEmail: session.email,
      action: "ADMIN_LOGOUT",
      targetType: "SESSION",
      targetId: session.email,
    });
  }
  await clearAdminSessionCookie();
  return NextResponse.json({ success: true });
}
