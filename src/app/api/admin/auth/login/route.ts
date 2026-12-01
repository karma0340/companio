import { NextRequest, NextResponse } from "next/server";
import {
  checkAdminRateLimit,
  clearAdminAuthFailures,
  isAdminConfigured,
  recordAdminAuthFailure,
  setAdminSessionCookie,
  verifyAdminAccessKey,
  verifyAdminCredentials,
} from "@/lib/admin/auth";
import { writeAdminAuditLog } from "@/lib/admin/audit";

export const dynamic = "force-dynamic";

function getClientKey(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}

export async function POST(req: NextRequest) {
  try {
    if (!isAdminConfigured()) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const body = await req.json().catch(() => ({}));
    const accessKey = String(body.accessKey || "");

    if (!verifyAdminAccessKey(accessKey)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const clientKey = getClientKey(req);
    const rate = checkAdminRateLimit(clientKey);
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, error: `Too many failed attempts. Retry in ${rate.retryAfterSeconds ?? 60}s.` },
        { status: 429 }
      );
    }

    const email = String(body.email || "").trim();
    const password = String(body.password || "");
    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Admin email and password are required." },
        { status: 400 }
      );
    }

    if (!verifyAdminCredentials(email, password)) {
      recordAdminAuthFailure(clientKey);
      return NextResponse.json(
        { success: false, error: "Invalid admin email or password." },
        { status: 401 }
      );
    }

    clearAdminAuthFailures(clientKey);
    await setAdminSessionCookie(email.toLowerCase());
    await writeAdminAuditLog({
      adminEmail: email.toLowerCase(),
      action: "ADMIN_LOGIN",
      targetType: "SESSION",
      targetId: clientKey,
    });

    return NextResponse.json({ success: true, redirectTo: "/admin" });
  } catch (err) {
    console.error("[ADMIN LOGIN ERROR]:", err);
    return NextResponse.json({ success: false, error: "Authentication error." }, { status: 500 });
  }
}
