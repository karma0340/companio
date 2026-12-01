import { prisma } from "@/lib/prisma";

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
    activityTitle: string;
    cityName: string;
    scheduledDate: string;
    totalAmount: number;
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

export async function getOverviewMetrics(): Promise<OverviewMetrics> {
  const now = new Date();
  const fourteenDaysAgo = new Date(now);
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 13);
  fourteenDaysAgo.setHours(0, 0, 0, 0);

  const [
    paidBookingsAgg,
    escrowHeldAgg,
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
    passRevenueAgg,
    recentChartBookings,
    cities,
    recentBookingsRaw,
    pendingCashoutsRaw,
  ] = await Promise.all([
    prisma.booking.aggregate({
      where: {
        ...REAL_BOOKING_WHERE,
        escrowStatus: { in: ["HELD_IN_ESCROW", "RELEASED_TO_HOST"] },
      },
      _sum: {
        totalAmount: true,
        platformFee: true,
      },
    }),
    prisma.booking.aggregate({
      where: {
        ...REAL_BOOKING_WHERE,
        escrowStatus: "HELD_IN_ESCROW",
      },
      _sum: { totalAmount: true },
      _count: { id: true },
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
    prisma.accessPass.aggregate({
      where: { status: "ACTIVE" },
      _sum: { pricePaid: true },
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
        status: true,
        escrowStatus: true,
        member: { select: { name: true, phone: true } },
        companion: { select: { displayName: true } },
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
    totalGmv: Number(paidBookingsAgg._sum.totalAmount || 0),
    platformRevenue30Pct: Number(paidBookingsAgg._sum.platformFee || 0),
    passRevenue: Number(passRevenueAgg._sum.pricePaid || 0),
    escrowHeldAmount: Number(escrowHeldAgg._sum.totalAmount || 0),
    escrowHeldCount: escrowHeldAgg._count.id || 0,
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
    revenueChartPoints: Array.from(dayMap.values()),
    cityHubs: cities.map((c) => ({
      id: c.id,
      name: c.name,
      hostsCount: c._count.companions,
      bookingsCount: c._count.bookings,
      isActive: c.isActive,
    })),
    recentBookings: recentBookingsRaw.map((b) => ({
      id: b.id,
      bookingNumber: b.bookingNumber,
      memberName: b.member.name || b.member.phone || "Member",
      hostName: b.companion.displayName,
      activityTitle: b.activity.title,
      cityName: b.city.name,
      scheduledDate: b.scheduledDate.toISOString(),
      totalAmount: Number(b.totalAmount),
      status: b.status,
      escrowStatus: b.escrowStatus,
    })),
    pendingCashouts: pendingCashoutsRaw.map((tx) => ({
      id: tx.id,
      hostName: tx.user.name || tx.user.phone || "Host",
      upiId: tx.recipientUpiId,
      amount: Number(tx.amount),
      createdAt: tx.createdAt.toISOString(),
    })),
  };
}
