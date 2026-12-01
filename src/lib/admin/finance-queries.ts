import { prisma } from "@/lib/prisma";
import { getHostWalletSummary } from "@/lib/payouts";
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
  status: string;
  createdAt: string;
  walletBalance: number;
  withdrawableBalance: number;
  pendingSettlementBalance: number;
  hasFundAccount: boolean;
}

export interface PayoutsConsoleData {
  cashouts: AdminCashoutRow[];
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

export interface TransactionsLedgerData {
  transactions: AdminTransactionRow[];
  passes: AdminAccessPassRow[];
  coinTxs: AdminCoinTxRow[];
  chatUnlocksCount: number;
}

export async function getPayoutsConsoleData(): Promise<PayoutsConsoleData> {
  const cashoutsRaw = await prisma.transaction.findMany({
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
  });

  const uniqueUserIds = Array.from(new Set(cashoutsRaw.map((c) => c.userId)));
  const summaries = await Promise.all(
    uniqueUserIds.map(async (uid) => {
      const summary = await getHostWalletSummary(uid);
      return [uid, summary] as const;
    })
  );
  const summaryMap = new Map(summaries);

  return {
    razorpayXConfigured: isRazorpayXConfigured(),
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
      take: 200,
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

  return {
    transactions: transactionsRaw.map((t) => ({
      id: t.id,
      userName: t.user.name || t.user.phone || "User",
      bookingNumber: t.booking?.bookingNumber || null,
      type: t.type,
      amount: Number(t.amount),
      feeAmount: Number(t.feeAmount),
      netAmount: Number(t.netAmount),
      gateway: t.gateway,
      gatewayTransactionId: t.gatewayTransactionId,
      recipientUpiId: t.recipientUpiId,
      status: t.status,
      createdAt: t.createdAt.toISOString(),
    })),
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
  };
}
