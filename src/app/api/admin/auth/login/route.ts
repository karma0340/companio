import { NextRequest, NextResponse } from "next/server";
import { authenticateAdmin } from "@/lib/admin-auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const passcode = body.passcode || body.password || "";
    const identifier = body.phone || body.email || "";

    const result = await authenticateAdmin(passcode, identifier);
    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 401 });
    }

    return NextResponse.json({
      success: true,
      message: "Admin operator authorized successfully.",
      admin: {
        id: result.admin?.id,
        name: result.admin?.name,
        role: result.admin?.role,
      },
    });
  } catch (err: any) {
    console.error("[ADMIN LOGIN API ERROR]:", err);
    return NextResponse.json({ success: false, error: err.message || "Authentication failed." }, { status: 500 });
  }
}
