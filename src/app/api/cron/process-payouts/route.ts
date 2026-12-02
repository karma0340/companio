import { NextRequest, NextResponse } from "next/server";
import { runAutomatedHostPayoutBatch } from "@/lib/payouts";
import { checkAndExpireSlaBookings } from "@/lib/bookings";

export const dynamic = "force-dynamic";

async function handleCron(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (cronSecret) {
    const authHeader = req.headers.get("authorization") || "";
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const [slaRes, payoutBatch] = await Promise.all([
      checkAndExpireSlaBookings().catch(() => ({ expiredCount: 0, expiredIds: [] })),
      runAutomatedHostPayoutBatch(),
    ]);

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      slaExpiredCount: slaRes.expiredCount,
      ...payoutBatch,
    });
  } catch (error) {
    console.error("[CRON PROCESS PAYOUTS ERROR]:", error);
    return NextResponse.json(
      { success: false, error: (error as Error).message || "Cron payout batch failed" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  return handleCron(req);
}

export async function POST(req: NextRequest) {
  return handleCron(req);
}
