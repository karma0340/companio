import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin/auth";
import { getPayoutsConsoleData } from "@/lib/admin/finance-queries";

export const dynamic = "force-dynamic";

function escapeCsv(val: unknown): string {
  const str = String(val ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsv(headers: string[], rows: unknown[][]): string {
  const lines = [
    headers.map(escapeCsv).join(","),
    ...rows.map((r) => r.map(escapeCsv).join(",")),
  ];
  return `\uFEFF${lines.join("\r\n")}`;
}

export async function GET(req: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const type = req.nextUrl.searchParams.get("type") || "transactions";
  const includeTest = req.nextUrl.searchParams.get("test") === "1";

  try {
    if (type === "payouts") {
      const payouts = await getPayoutsConsoleData();
      const csv = buildCsv(
        [
          "Host Name",
          "Phone",
          "City",
          "UPI ID",
          "Completed Bookings",
          "Active Bookings",
          "Bookings Total (100%)",
          "Host Share (70%)",
          "App Share (30%)",
          "Already Paid Out",
          "Ready To Pay Now",
          "48h T+2 Hold",
          "Upcoming In Escrow (70%)",
        ],
        payouts.hostPayables.map((h) => [
          h.hostName,
          h.hostPhone || "",
          h.cityName,
          h.upiId || "",
          h.completedBookingsCount,
          h.activeBookingsCount,
          h.totalBookingVolume100,
          h.hostShare70Total,
          h.platformShare30Total,
          h.alreadyPaidOut,
          h.readyToPayNow,
          h.t2HoldAmount,
          h.escrowUpcoming70,
        ])
      );

      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="meetzy-host-payouts-${new Date().toISOString().slice(0, 10)}.csv"`,
        },
      });
    }

    const txs = await prisma.transaction.findMany({
      orderBy: { createdAt: "desc" },
      take: 1000,
      include: {
        user: { select: { name: true, phone: true } },
        booking: { select: { bookingNumber: true } },
      },
    });

    const filtered = txs.filter((t) => {
      if (includeTest) return true;
      const g = (t.gatewayTransactionId || "").toLowerCase();
      return !t.isTest && !g.startsWith("pay_mock_") && !g.startsWith("order_dev_");
    });

    const csv = buildCsv(
      [
        "Date (IST)",
        "Type",
        "Status",
        "User",
        "Phone",
        "Booking #",
        "Amount (INR)",
        "Fee / Cut (INR)",
        "Net Amount (INR)",
        "Gateway",
        "Gateway / UTR Ref",
        "Host UPI",
        "Notes",
      ],
      filtered.map((t) => [
        t.createdAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
        t.type,
        t.status,
        t.user.name || "User",
        t.user.phone || "",
        t.booking?.bookingNumber || "",
        Number(t.amount),
        Number(t.feeAmount),
        Number(t.netAmount),
        t.gateway,
        t.gatewayTransactionId || "",
        t.recipientUpiId || "",
        t.notes || "",
      ])
    );

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="meetzy-transactions-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  } catch (error) {
    console.error("[ADMIN EXPORT CSV ERROR]:", error);
    return NextResponse.json({ success: false, error: "Failed to export CSV" }, { status: 500 });
  }
}
