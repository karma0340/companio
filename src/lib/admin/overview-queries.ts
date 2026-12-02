import { prisma } from "@/lib/prisma";
import { getBookingMoneySplit } from "@/lib/escrow";
import { getHostWalletSummary } from "@/lib/payouts";

export interface OverviewFinancialSummary {
  totalCashReceived: number;
  bookingsTotal100: number;
  bookingsCount: number;
  bookingsHostShare70: number;
  bookingsPlatformShare30: number;
  bookingsNetFee: number;
  bookingsGstInside30: number;
  heldBookingsAmount100: number;
  heldBookingsCount: number;
  heldHostShare70: number;
  heldPlatformShare30: number;
  earnedBookingsAmount100: number;
  earnedBookingsCount: number;
  earnedHostShare70: number;
  earnedPlatformShare30: number;
  hostRegistrationsTotal: number;
  hostRegistrationsCount: number;
  passesTotal: number;
  passesCount: number;
  coinTopupsTotal: number;
  coinTopupsCount: number;
  penaltiesTotal: number;
  refundedTotal: number;
  earnedPlatformTotal: number;
  totalPaidToHosts: number;
  hostWalletsOwedTotal: number;
  hostReadyToPayNow: number;
  hostT2HoldAmount: number;
  totalGstInsideRevenue: number;
  estimatedGatewayFee: number;
  estimatedNetCashInBank: number;
}

export interface OverviewMetrics {
  totalGmv: number;
  platformRevenue30Pct: number;
  passRevenue: number;
  escrowHeldAmount: number;
  escrowHeldCount: number;
  pendingBookingsCount: number;
  completedMeetupsCount: number;
  totalBookingsCount: number;
  pendingPayoutsAmount: number;
  pendingPayoutsCount: number;
  activeSafetyAlertsCount: number;
  openTicketsCount: number;
  pendingApplicationsCount: number;
  activeHostsCount: number;
  onlineHostsNowCount: number;
  genuineHostsCount: number;
  seededHostsCount: number;
  totalUsersCount: number;
  financialSummary: OverviewFinancialSummary;
  testBookingsCount: number;
  testBookingsTotal: number;
  revenueChartPoints: Array<{
    label: string;
    amount: number;
    count: number;
  }>;
  cityHubs: Array<{
    id: string;
    name: string;
    hostsCount: number;
    bookingsCount: number;
    isActive: boolean;
  }>;
  recentBookings: Array<{
    id: string;
    bookingNumber: string;
    memberName: string;
    hostName: string;
    hostUpiId: string | null;
    activityTitle: string;
    cityName: string;
    scheduledDate: string;
    totalAmount: number;
    hostShare70: number;
    platformShare30: number;
    status: string;
    escrowStatus: string;
  }>;
  pendingCashouts: Array<{
    id: string;
    hostName: string;
    upiId: string | null;
    amount: number;
    createdAt: string;
  }>;
}

const REAL_BOOKING_WHERE = {
  NOT: {
    bookingNumber: {
      startsWith: "CMP-SEED-",
    },
  },
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function isMockPayment(paymentId?: string | null, isTestFlag?: boolean): boolean {
  if (isTestFlag) return true;
  const pid = (paymentId || "").trim().toLowerCase();
  return pid.startsWith("pay_mock_") || pid.startsWith("order_dev_");
}

export async function getOverviewMetrics(): Promise<OverviewMetrics> {
  const now = new Date();
  const fourteenDaysAgo = new Date(now);
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 13);
  fourteenDaysAgo.setHours(0, 0, 0, 0);

  const [
    allRealBookings,
    pendingBookingsCount,
    completedMeetupsCount,
    totalBookingsCount,
    pendingCashoutsAgg,
    activeSafetyAlertsCount,
    openTicketsCount,
    pendingApplicationsCount,
    activeHostsCount,
    onlineHostsNowCount,
    genuineHostsCount,
    seededHostsCount,
    totalUsersCount,
    activePassesRaw,
    allCashTxsRaw,
    walletHostsRaw,
    recentChartBookings,
    cities,
    recentBookingsRaw,
    pendingCashoutsRaw,
  ] = await Promise.all([
    prisma.booking.findMany({
      where: REAL_BOOKING_WHERE,
      select: {
        id: true,
        totalAmount: true,
        companionFee: true,
        platformFee: true,
        gstAmount: true,
        razorpayPaymentId: true,
        status: true,
        escrowStatus: true,
      },
    }),
    prisma.booking.count({
      where: {
        ...REAL_BOOKING_WHERE,
        status: "PENDING_ACCEPTANCE",
      },
    }),
    prisma.booking.count({
      where: {
        ...REAL_BOOKING_WHERE,
        status: "COMPLETED",
      },
    }),
    prisma.booking.count({
      where: REAL_BOOKING_WHERE,
    }),
    prisma.transaction.aggregate({
      where: {
        type: "WALLET_CASHOUT",
        status: "PENDING",
      },
      _sum: { amount: true },
      _count: { id: true },
    }),
    prisma.safetyAlert.count({
      where: { status: "ACTIVE" },
    }),
    prisma.grievanceTicket.count({
      where: { status: { in: ["OPEN", "IN_PROGRESS"] } },
    }),
    prisma.hostApplication.count({
      where: {
        screeningStatus: { in: ["SUBMITTED", "FEE_PAID", "UNDER_REVIEW"] },
      },
    }),
    prisma.companion.count({
      where: { isAvailable: true, user: { isSuspended: false } },
    }),
    prisma.companion.count({
      where: {
        user: {
          isSeeded: false,
          isSuspended: false,
          lastActiveAt: { gte: new Date(Date.now() - 15 * 60 * 1000) },
        },
      },
    }),
    prisma.companion.count({
      where: { user: { isSeeded: false } },
    }),
    prisma.companion.count({
      where: { user: { isSeeded: true } },
    }),
    prisma.user.count(),
    prisma.accessPass.findMany({
      where: { status: "ACTIVE" },
      select: { pricePaid: true, razorpayPaymentId: true },
    }),
    prisma.transaction.findMany({
      where: {
        type: {
          in: [
            "HOST_REGISTRATION",
            "COIN_TOPUP",
            "CANCELLATION_PENALTY",
            "WALLET_CASHOUT",
            "ESCROW_DEPOSIT",
          ],
        },
      },
      select: {
        type: true,
        status: true,
        amount: true,
        feeAmount: true,
        netAmount: true,
        gatewayTransactionId: true,
        isTest: true,
      },
    }),
    prisma.companion.findMany({
      where: {
        user: { isSeeded: false, walletBalance: { gt: 0 } },
      },
      select: { userId: true, user: { select: { walletBalance: true } } },
    }),
    prisma.booking.findMany({
      where: {
        ...REAL_BOOKING_WHERE,
        createdAt: { gte: fourteenDaysAgo },
      },
      select: {
        createdAt: true,
        totalAmount: true,
      },
    }),
    prisma.city.findMany({
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        isActive: true,
        _count: {
          select: {
            companions: true,
            bookings: true,
          },
        },
      },
    }),
    prisma.booking.findMany({
      where: REAL_BOOKING_WHERE,
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        bookingNumber: true,
        scheduledDate: true,
        totalAmount: true,
        companionFee: true,
        platformFee: true,
        gstAmount: true,
        status: true,
        escrowStatus: true,
        member: { select: { name: true, phone: true } },
        companion: { select: { displayName: true, upiId: true } },
        activity: { select: { title: true } },
        city: { select: { name: true } },
      },
    }),
    prisma.transaction.findMany({
      where: {
        type: "WALLET_CASHOUT",
        status: "PENDING",
      },
      orderBy: { createdAt: "asc" },
      take: 5,
      select: {
        id: true,
        amount: true,
        recipientUpiId: true,
        createdAt: true,
        user: { select: { name: true, phone: true } },
      },
    }),
  ]);

  // Multi-source accounting reconciliation
  const paidBookings = allRealBookings.filter(
    (b) => b.escrowStatus === "HELD_IN_ESCROW" || b.escrowStatus === "RELEASED_TO_HOST"
  );
  const testBookings = paidBookings.filter((b) => isMockPayment(b.razorpayPaymentId));
  const testBookingsCount = testBookings.length;
  const testBookingsTotal = round2(testBookings.reduce((s, b) => s + Number(b.totalAmount), 0));

  let bookingsTotal100 = 0;
  let bookingsHostShare70 = 0;
  let bookingsPlatformShare30 = 0;
  let bookingsNetFee = 0;
  let bookingsGstInside30 = 0;
  let heldBookingsAmount100 = 0;
  let heldBookingsCount = 0;
  let heldHostShare70 = 0;
  let heldPlatformShare30 = 0;
  let earnedBookingsAmount100 = 0;
  let earnedBookingsCount = 0;
  let earnedHostShare70 = 0;
  let earnedPlatformShare30 = 0;

  for (const b of paidBookings) {
    const split = getBookingMoneySplit({
      totalAmount: Number(b.totalAmount),
      companionFee: Number(b.companionFee),
      platformFee: Number(b.platformFee),
      gstAmount: Number(b.gstAmount),
    });
    bookingsTotal100 += split.total;
    bookingsHostShare70 += split.hostShare70;
    bookingsPlatformShare30 += split.platformShare30;
    bookingsNetFee += split.netPlatformFee;
    bookingsGstInside30 += split.gstInside30;

    if (b.escrowStatus === "HELD_IN_ESCROW") {
      heldBookingsAmount100 += split.total;
      heldBookingsCount += 1;
      heldHostShare70 += split.hostShare70;
      heldPlatformShare30 += split.platformShare30;
    } else if (b.escrowStatus === "RELEASED_TO_HOST") {
      earnedBookingsAmount100 += split.total;
      earnedBookingsCount += 1;
      earnedHostShare70 += split.hostShare70;
      earnedPlatformShare30 += split.platformShare30;
    }
  }

  let hostRegistrationsTotal = 0;
  let hostRegistrationsCount = 0;
  let hostRegistrationsGst = 0;
  let coinTopupsTotal = 0;
  let coinTopupsCount = 0;
  let coinTopupsGst = 0;
  let penaltiesTotal = 0;
  let totalPaidToHosts = 0;
  let refundedTotal = 0;

  for (const t of allCashTxsRaw) {
    const amt = Number(t.amount || 0);
    const fee = Number(t.feeAmount || 0);
    if (t.type === "HOST_REGISTRATION" && t.status === "SUCCESS") {
      hostRegistrationsTotal += amt;
      hostRegistrationsCount += 1;
      hostRegistrationsGst += fee > 0 ? fee : round2(amt - amt / 1.18);
    } else if (t.type === "COIN_TOPUP" && t.status === "SUCCESS") {
      coinTopupsTotal += amt;
      coinTopupsCount += 1;
      coinTopupsGst += fee > 0 ? fee : round2(amt - amt / 1.18);
    } else if (t.type === "CANCELLATION_PENALTY" && t.status === "SUCCESS") {
      penaltiesTotal += amt;
    } else if (t.type === "WALLET_CASHOUT" && t.status === "SUCCESS") {
      totalPaidToHosts += amt;
    } else if (t.type === "ESCROW_DEPOSIT" && t.status === "REFUNDED") {
      refundedTotal += amt;
    }
  }

  const passesTotal = round2(activePassesRaw.reduce((s, p) => s + Number(p.pricePaid || 0), 0));
  const passesCount = activePassesRaw.length;
  const passesGst = round2(passesTotal - passesTotal / 1.18);

  const walletSummaries = await Promise.all(
    walletHostsRaw.map((h) => getHostWalletSummary(h.userId))
  );
  const hostWalletsOwedTotal = round2(
    walletHostsRaw.reduce((s, h) => s + Number(h.user.walletBalance || 0), 0)
  );
  const hostReadyToPayNow = round2(
    walletSummaries.reduce((s, w) => s + w.withdrawableBalance, 0)
  );
  const hostT2HoldAmount = round2(
    walletSummaries.reduce((s, w) => s + w.pendingSettlementBalance, 0)
  );

  const totalCashReceived = round2(
    bookingsTotal100 +
      hostRegistrationsTotal +
      passesTotal +
      coinTopupsTotal +
      penaltiesTotal
  );
  const earnedPlatformTotal = round2(
    earnedPlatformShare30 +
      hostRegistrationsTotal +
      passesTotal +
      coinTopupsTotal +
      penaltiesTotal
  );
  const totalGstInsideRevenue = round2(
    bookingsGstInside30 + hostRegistrationsGst + passesGst + coinTopupsGst
  );
  const estimatedGatewayFee = round2(totalCashReceived * 0.0236);
  const estimatedNetCashInBank = round2(
    totalCashReceived - totalPaidToHosts - estimatedGatewayFee
  );

  const financialSummary: OverviewFinancialSummary = {
    totalCashReceived,
    bookingsTotal100: round2(bookingsTotal100),
    bookingsCount: paidBookings.length,
    bookingsHostShare70: round2(bookingsHostShare70),
    bookingsPlatformShare30: round2(bookingsPlatformShare30),
    bookingsNetFee: round2(bookingsNetFee),
    bookingsGstInside30: round2(bookingsGstInside30),
    heldBookingsAmount100: round2(heldBookingsAmount100),
    heldBookingsCount,
    heldHostShare70: round2(heldHostShare70),
    heldPlatformShare30: round2(heldPlatformShare30),
    earnedBookingsAmount100: round2(earnedBookingsAmount100),
    earnedBookingsCount,
    earnedHostShare70: round2(earnedHostShare70),
    earnedPlatformShare30: round2(earnedPlatformShare30),
    hostRegistrationsTotal: round2(hostRegistrationsTotal),
    hostRegistrationsCount,
    passesTotal,
    passesCount,
    coinTopupsTotal: round2(coinTopupsTotal),
    coinTopupsCount,
    penaltiesTotal: round2(penaltiesTotal),
    refundedTotal: round2(refundedTotal),
    earnedPlatformTotal,
    totalPaidToHosts: round2(totalPaidToHosts),
    hostWalletsOwedTotal,
    hostReadyToPayNow,
    hostT2HoldAmount,
    totalGstInsideRevenue,
    estimatedGatewayFee,
    estimatedNetCashInBank,
  };

  // Build dense 14-day series
  const dayMap = new Map<string, { label: string; amount: number; count: number }>();
  for (let i = 0; i < 14; i++) {
    const d = new Date(fourteenDaysAgo);
    d.setDate(fourteenDaysAgo.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    dayMap.set(key, { label, amount: 0, count: 0 });
  }

  for (const row of recentChartBookings) {
    const key = row.createdAt.toISOString().slice(0, 10);
    const entry = dayMap.get(key);
    if (entry) {
      entry.amount += Number(row.totalAmount);
      entry.count += 1;
    }
  }

  return {
    totalGmv: totalCashReceived,
    platformRevenue30Pct: round2(bookingsPlatformShare30),
    passRevenue: passesTotal,
    escrowHeldAmount: round2(heldBookingsAmount100),
    escrowHeldCount: heldBookingsCount,
    pendingBookingsCount,
    completedMeetupsCount,
    totalBookingsCount,
    pendingPayoutsAmount: Number(pendingCashoutsAgg._sum.amount || 0),
    pendingPayoutsCount: pendingCashoutsAgg._count.id || 0,
    activeSafetyAlertsCount,
    openTicketsCount,
    pendingApplicationsCount,
    activeHostsCount,
    onlineHostsNowCount,
    genuineHostsCount,
    seededHostsCount,
    totalUsersCount,
    financialSummary,
    testBookingsCount,
    testBookingsTotal,
    revenueChartPoints: Array.from(dayMap.values()),
    cityHubs: cities.map((c) => ({
      id: c.id,
      name: c.name,
      hostsCount: c._count.companions,
      bookingsCount: c._count.bookings,
      isActive: c.isActive,
    })),
    recentBookings: recentBookingsRaw.map((b) => {
      const split = getBookingMoneySplit({
        totalAmount: Number(b.totalAmount),
        companionFee: Number(b.companionFee),
        platformFee: Number(b.platformFee),
        gstAmount: Number(b.gstAmount),
      });
      return {
        id: b.id,
        bookingNumber: b.bookingNumber,
        memberName: b.member.name || b.member.phone || "Member",
        hostName: b.companion.displayName,
        hostUpiId: b.companion.upiId,
        activityTitle: b.activity.title,
        cityName: b.city.name,
        scheduledDate: b.scheduledDate.toISOString(),
        totalAmount: split.total,
        hostShare70: split.hostShare70,
        platformShare30: split.platformShare30,
        status: b.status,
        escrowStatus: b.escrowStatus,
      };
    }),
    pendingCashouts: pendingCashoutsRaw.map((tx) => ({
      id: tx.id,
      hostName: tx.user.name || tx.user.phone || "Host",
      upiId: tx.recipientUpiId,
      amount: Number(tx.amount),
      createdAt: tx.createdAt.toISOString(),
    })),
  };
}
