import { prisma } from "@/lib/prisma";
import { getHostWalletSummary } from "@/lib/payouts";
import { getBookingMoneySplit } from "@/lib/escrow";
import { isRazorpayXConfigured } from "@/lib/razorpay";

export interface AdminCashoutRow {
  id: string;
  userId: string;
  hostName: string;
  hostPhone: string | null;
  upiId: string | null;
  amount: number;
  feeAmount: number;
  netAmount: number;
  gateway: string;
  gatewayTransactionId: string | null;
  failureReason: string | null;
  notes: string | null;
  status: string;
  createdAt: string;
  walletBalance: number;
  withdrawableBalance: number;
  pendingSettlementBalance: number;
  hasFundAccount: boolean;
}

export interface AdminHostWalletRow {
  userId: string;
  companionId: string;
  hostName: string;
  cityName: string;
  upiId: string | null;
  walletBalance: number;
  withdrawableBalance: number;
  pendingSettlementBalance: number;
  nextUnlockAt: string | null;
}

export interface AdminHostPayableRow {
  userId: string;
  companionId: string;
  hostName: string;
  hostPhone: string | null;
  cityName: string;
  upiId: string | null;
  upiVerified: boolean;
  hasFundAccount: boolean;
  completedBookingsCount: number;
  activeBookingsCount: number;
  totalBookingVolume100: number;
  hostShare70Total: number;
  platformShare30Total: number;
  escrowUpcoming70: number;
  walletBalance: number;
  readyToPayNow: number;
  t2HoldAmount: number;
  nextUnlockAt: string | null;
  pendingRequestsAmount: number;
  alreadyPaidOut: number;
}

export interface PayoutsConsoleData {
  cashouts: AdminCashoutRow[];
  hostWallets: AdminHostWalletRow[];
  hostPayables: AdminHostPayableRow[];
  razorpayXConfigured: boolean;
}

export interface AdminTransactionRow {
  id: string;
  userName: string;
  bookingNumber: string | null;
  type: string;
  amount: number;
  feeAmount: number;
  netAmount: number;
  gateway: string;
  gatewayTransactionId: string | null;
  recipientUpiId: string | null;
  notes: string | null;
  isTest: boolean;
  status: string;
  createdAt: string;
}

export interface AdminAccessPassRow {
  id: string;
  userName: string;
  userPhone: string | null;
  tier: string;
  pricePaid: number;
  razorpayPaymentId: string | null;
  status: string;
  validFrom: string | null;
  validUntil: string | null;
}

export interface AdminCoinTxRow {
  id: string;
  userName: string;
  amount: number;
  balanceAfter: number;
  type: string;
  description: string | null;
  createdAt: string;
}

export interface LedgerSummaryTotals {
  totalCashIn: number;
  bookingEscrowIn: number;
  hostRegistrationsIn: number;
  passesIn: number;
  coinTopupsIn: number;
  penaltiesIn: number;
  payoutsOut: number;
  testTransactionsCount: number;
}

export interface TransactionsLedgerData {
  transactions: AdminTransactionRow[];
  passes: AdminAccessPassRow[];
  coinTxs: AdminCoinTxRow[];
  chatUnlocksCount: number;
  summary: LedgerSummaryTotals;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export async function getPayoutsConsoleData(): Promise<PayoutsConsoleData> {
  const [cashoutsRaw, walletHostsRaw, hostsWithBookingsRaw] = await Promise.all([
    prisma.transaction.findMany({
      where: { type: "WALLET_CASHOUT" },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 150,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            phone: true,
            walletBalance: true,
            companion: {
              select: {
                displayName: true,
                upiId: true,
                razorpayFundAccountId: true,
              },
            },
          },
        },
      },
    }),
    prisma.companion.findMany({
      where: {
        user: { walletBalance: { gt: 0 } },
      },
      orderBy: { user: { walletBalance: "desc" } },
      select: {
        id: true,
        userId: true,
        displayName: true,
        upiId: true,
        city: { select: { name: true } },
        user: { select: { walletBalance: true } },
      },
    }),
    prisma.companion.findMany({
      where: {
        OR: [
          { user: { walletBalance: { gt: 0 } } },
          {
            bookings: {
              some: {
                NOT: { bookingNumber: { startsWith: "CMP-SEED-" } },
              },
            },
          },
        ],
      },
      select: {
        id: true,
        userId: true,
        displayName: true,
        upiId: true,
        upiVerified: true,
        razorpayFundAccountId: true,
        city: { select: { name: true } },
        user: {
          select: {
            phone: true,
            walletBalance: true,
          },
        },
        bookings: {
          where: {
            NOT: { bookingNumber: { startsWith: "CMP-SEED-" } },
            escrowStatus: { in: ["HELD_IN_ESCROW", "RELEASED_TO_HOST"] },
          },
          select: {
            totalAmount: true,
            companionFee: true,
            platformFee: true,
            gstAmount: true,
            status: true,
            escrowStatus: true,
          },
        },
      },
    }),
  ]);

  const uniqueUserIds = Array.from(
    new Set([
      ...cashoutsRaw.map((c) => c.userId),
      ...walletHostsRaw.map((h) => h.userId),
      ...hostsWithBookingsRaw.map((h) => h.userId),
    ])
  );
  const summaries = await Promise.all(
    uniqueUserIds.map(async (uid) => {
      const summary = await getHostWalletSummary(uid);
      return [uid, summary] as const;
    })
  );
  const summaryMap = new Map(summaries);

  // Sum paid & pending cashouts by user
  const cashoutTotalsByUser = new Map<string, { paid: number; pending: number }>();
  for (const c of cashoutsRaw) {
    const entry = cashoutTotalsByUser.get(c.userId) || { paid: 0, pending: 0 };
    if (c.status === "SUCCESS") entry.paid += Number(c.netAmount || c.amount || 0);
    else if (c.status === "PENDING") entry.pending += Number(c.netAmount || c.amount || 0);
    cashoutTotalsByUser.set(c.userId, entry);
  }

  const hostPayables: AdminHostPayableRow[] = hostsWithBookingsRaw
    .map((h) => {
      const s = summaryMap.get(h.userId);
      const totals = cashoutTotalsByUser.get(h.userId) || { paid: 0, pending: 0 };

      let completedBookingsCount = 0;
      let activeBookingsCount = 0;
      let totalBookingVolume100 = 0;
      let hostShare70Total = 0;
      let platformShare30Total = 0;
      let escrowUpcoming70 = 0;

      for (const b of h.bookings) {
        const split = getBookingMoneySplit({
          totalAmount: Number(b.totalAmount),
          companionFee: Number(b.companionFee),
          platformFee: Number(b.platformFee),
          gstAmount: Number(b.gstAmount),
        });
        totalBookingVolume100 += split.total;
        hostShare70Total += split.hostShare70;
        platformShare30Total += split.platformShare30;
        if (b.escrowStatus === "RELEASED_TO_HOST" || b.status === "COMPLETED") {
          completedBookingsCount += 1;
        } else {
          activeBookingsCount += 1;
          escrowUpcoming70 += split.hostShare70;
        }
      }

      return {
        userId: h.userId,
        companionId: h.id,
        hostName: h.displayName,
        hostPhone: h.user.phone,
        cityName: h.city.name,
        upiId: h.upiId,
        upiVerified: h.upiVerified,
        hasFundAccount: Boolean(h.razorpayFundAccountId),
        completedBookingsCount,
        activeBookingsCount,
        totalBookingVolume100: round2(totalBookingVolume100),
        hostShare70Total: round2(hostShare70Total),
        platformShare30Total: round2(platformShare30Total),
        escrowUpcoming70: round2(escrowUpcoming70),
        walletBalance: round2(Number(h.user.walletBalance || 0)),
        readyToPayNow: s?.withdrawableBalance ?? 0,
        t2HoldAmount: s?.pendingSettlementBalance ?? 0,
        nextUnlockAt: s?.nextUnlockAt ?? null,
        pendingRequestsAmount: round2(totals.pending),
        alreadyPaidOut: round2(totals.paid),
      };
    })
    .sort((a, b) => b.readyToPayNow - a.readyToPayNow || b.walletBalance - a.walletBalance || b.totalBookingVolume100 - a.totalBookingVolume100);

  return {
    razorpayXConfigured: isRazorpayXConfigured(),
    hostPayables,
    hostWallets: walletHostsRaw.map((h) => {
      const s = summaryMap.get(h.userId);
      return {
        userId: h.userId,
        companionId: h.id,
        hostName: h.displayName,
        cityName: h.city.name,
        upiId: h.upiId,
        walletBalance: Number(h.user.walletBalance),
        withdrawableBalance: s?.withdrawableBalance ?? 0,
        pendingSettlementBalance: s?.pendingSettlementBalance ?? 0,
        nextUnlockAt: s?.nextUnlockAt ?? null,
      };
    }),
    cashouts: cashoutsRaw.map((c) => {
      const summary = summaryMap.get(c.userId);
      return {
        id: c.id,
        userId: c.userId,
        hostName: c.user.companion?.displayName || c.user.name || c.user.phone || "Host",
        hostPhone: c.user.phone,
        upiId: c.recipientUpiId || c.user.companion?.upiId || null,
        amount: Number(c.amount),
        feeAmount: Number(c.feeAmount),
        netAmount: Number(c.netAmount),
        gateway: c.gateway,
        gatewayTransactionId: c.gatewayTransactionId,
        failureReason: c.failureReason,
        notes: c.notes,
        status: c.status,
        createdAt: c.createdAt.toISOString(),
        walletBalance: Number(c.user.walletBalance),
        withdrawableBalance: summary?.withdrawableBalance ?? 0,
        pendingSettlementBalance: summary?.pendingSettlementBalance ?? 0,
        hasFundAccount: Boolean(c.user.companion?.razorpayFundAccountId),
      };
    }),
  };
}

export async function getTransactionsLedgerData(): Promise<TransactionsLedgerData> {
  const [transactionsRaw, passesRaw, coinTxsRaw, chatUnlocksCount] = await Promise.all([
    prisma.transaction.findMany({
      orderBy: { createdAt: "desc" },
      take: 250,
      include: {
        user: { select: { name: true, phone: true } },
        booking: { select: { bookingNumber: true } },
      },
    }),
    prisma.accessPass.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        user: { select: { name: true, phone: true } },
      },
    }),
    prisma.coinTransaction.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        user: { select: { name: true, phone: true } },
      },
    }),
    prisma.chatUnlock.count(),
  ]);

  let bookingEscrowIn = 0;
  let hostRegistrationsIn = 0;
  let passesIn = 0;
  let coinTopupsIn = 0;
  let penaltiesIn = 0;
  let payoutsOut = 0;
  let testTransactionsCount = 0;

  const transactions: AdminTransactionRow[] = transactionsRaw.map((t) => {
    const gatewayTxId = (t.gatewayTransactionId || "").toLowerCase();
    const rowIsTest =
      Boolean(t.isTest) ||
      gatewayTxId.startsWith("pay_mock_") ||
      gatewayTxId.startsWith("order_dev_");
    if (rowIsTest) testTransactionsCount += 1;

    const amt = Number(t.amount || 0);
    if (t.status === "SUCCESS") {
      if (t.type === "ESCROW_DEPOSIT") bookingEscrowIn += amt;
      else if (t.type === "HOST_REGISTRATION") hostRegistrationsIn += amt;
      else if (t.type === "PASS_PURCHASE") passesIn += amt;
      else if (t.type === "COIN_TOPUP") coinTopupsIn += amt;
      else if (t.type === "CANCELLATION_PENALTY") penaltiesIn += amt;
      else if (t.type === "WALLET_CASHOUT") payoutsOut += amt;
    }

    return {
      id: t.id,
      userName: t.user.name || t.user.phone || "User",
      bookingNumber: t.booking?.bookingNumber || null,
      type: t.type,
      amount: amt,
      feeAmount: Number(t.feeAmount),
      netAmount: Number(t.netAmount),
      gateway: t.gateway,
      gatewayTransactionId: t.gatewayTransactionId,
      recipientUpiId: t.recipientUpiId,
      notes: t.notes,
      isTest: rowIsTest,
      status: t.status,
      createdAt: t.createdAt.toISOString(),
    };
  });

  // Fallback check: include active AccessPasses if any older pass lacked a PASS_PURCHASE transaction row
  const activePassesTotal = passesRaw
    .filter((p) => p.status === "ACTIVE")
    .reduce((sum, p) => sum + Number(p.pricePaid || 0), 0);
  if (activePassesTotal > passesIn) {
    passesIn = activePassesTotal;
  }

  return {
    transactions,
    passes: passesRaw.map((p) => ({
      id: p.id,
      userName: p.user.name || p.user.phone || "Member",
      userPhone: p.user.phone,
      tier: p.tier,
      pricePaid: Number(p.pricePaid),
      razorpayPaymentId: p.razorpayPaymentId,
      status: p.status,
      validFrom: p.validFrom ? p.validFrom.toISOString() : null,
      validUntil: p.validUntil ? p.validUntil.toISOString() : null,
    })),
    coinTxs: coinTxsRaw.map((c) => ({
      id: c.id,
      userName: c.user.name || c.user.phone || "User",
      amount: c.amount,
      balanceAfter: c.balanceAfter,
      type: c.type,
      description: c.description,
      createdAt: c.createdAt.toISOString(),
    })),
    chatUnlocksCount,
    summary: {
      totalCashIn: round2(
        bookingEscrowIn + hostRegistrationsIn + passesIn + coinTopupsIn + penaltiesIn
      ),
      bookingEscrowIn: round2(bookingEscrowIn),
      hostRegistrationsIn: round2(hostRegistrationsIn),
      passesIn: round2(passesIn),
      coinTopupsIn: round2(coinTopupsIn),
      penaltiesIn: round2(penaltiesIn),
      payoutsOut: round2(payoutsOut),
      testTransactionsCount,
    },
  };
}
