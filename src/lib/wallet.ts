import prisma from "@/lib/prisma";
import { CoinTransactionType, HostLevel } from "@prisma/client";

export function generateReferralCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Removed ambiguous chars I, O, 0, 1
  let result = "";
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export interface BonusCalculation {
  baseCoins: number;
  bonusCoins: number;
  totalCoins: number;
  bonusPercent: number;
  label: string;
}

export const WELCOME_CHAT_COINS = 50;
export const REFERRAL_CHAT_COINS = 50;

export function calculateTopupBonus(amount: number, _isFirstTopup = false): BonusCalculation {
  const baseCoins = Math.max(0, Math.floor(amount)); // Exact 1 Coin = INR 1 (no extra top-up bonus)
  return {
    baseCoins,
    bonusCoins: 0,
    totalCoins: baseCoins,
    bonusPercent: 0,
    label: "1 INR = 1 Chat Coin",
  };
}

export async function ensureUserWallet(userId: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        coinBalance: true,
        referralCode: true,
        coinTransactions: {
          where: { type: CoinTransactionType.WELCOME_CREDIT },
          take: 1,
        },
      },
    });

    if (!user) return null;

    let updatedReferralCode = user.referralCode;
    if (!updatedReferralCode) {
      let code = generateReferralCode();
      let exists = await prisma.user.findUnique({ where: { referralCode: code } });
      while (exists) {
        code = generateReferralCode();
        exists = await prisma.user.findUnique({ where: { referralCode: code } });
      }
      await prisma.user.update({
        where: { id: userId },
        data: { referralCode: code },
      });
      updatedReferralCode = code;
    }

    // Ensure welcome chat coin ledger entry exists cleanly (50 coins strictly for in-app chats)
    if (user.coinTransactions.length === 0) {
      const creditToAdd = user.coinBalance === 0 ? WELCOME_CHAT_COINS : 0;
      await prisma.$transaction([
        prisma.user.update({
          where: { id: userId },
          data: {
            coinBalance: { increment: creditToAdd },
            creditBalance: WELCOME_CHAT_COINS,
          },
        }),
        prisma.coinTransaction.create({
          data: {
            userId,
            type: CoinTransactionType.WELCOME_CREDIT,
            amount: WELCOME_CHAT_COINS,
            balanceAfter: Math.max(WELCOME_CHAT_COINS, user.coinBalance),
            description: "Welcome bonus (+50 coins for in-app chats only)",
          },
        }),
      ]);
    }

    return {
      userId,
      referralCode: updatedReferralCode,
    };
  } catch (error) {
    console.error("[ENSURE_WALLET_ERROR]:", error);
    return null;
  }
}

export async function getWalletDetails(userId: string) {
  await ensureUserWallet(userId);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      emailVerified: true,
      phone: true,
      name: true,
      role: true,
      coinBalance: true,
      creditBalance: true,
      walletBalance: true,
      referralCode: true,
      coinTransactions: {
        orderBy: { createdAt: "desc" },
        take: 50,
      },
    },
  });

  if (!user) return null;

  // Count referral stats
  const [signedUpCount, completedMeetupsCount] = await Promise.all([
    prisma.user.count({
      where: { referredById: user.id },
    }),
    prisma.booking.count({
      where: {
        member: { referredById: user.id },
        status: "COMPLETED",
      },
    }),
  ]);

  const referralEarnings = completedMeetupsCount * REFERRAL_CHAT_COINS;

  // Check if first topup
  const topupCount = await prisma.coinTransaction.count({
    where: {
      userId,
      type: CoinTransactionType.TOPUP,
    },
  });

  return {
    user: {
      id: user.id,
      email: user.email,
      emailVerified: user.emailVerified,
      phone: user.phone,
      name: user.name,
      role: user.role,
      coinBalance: user.coinBalance,
      creditBalance: Number(user.creditBalance),
      moneyBalance: Number(user.walletBalance),
      referralCode: user.referralCode,
    },
    referral: {
      code: user.referralCode,
      signedUp: signedUpCount,
      completed: completedMeetupsCount,
      earned: referralEarnings,
    },
    isFirstTopup: topupCount === 0,
    transactions: user.coinTransactions.map((tx) => ({
      id: tx.id,
      type: tx.type,
      amount: tx.amount,
      balanceAfter: tx.balanceAfter,
      description: tx.description,
      createdAt: tx.createdAt.toISOString(),
      referenceId: tx.referenceId,
    })),
  };
}

export async function creditCoins(params: {
  userId: string;
  amount: number;
  type: CoinTransactionType;
  description: string;
  referenceId?: string;
}) {
  const { userId, amount, type, description, referenceId } = params;

  return await prisma.$transaction(async (tx) => {
    const updatedUser = await tx.user.update({
      where: { id: userId },
      data: {
        coinBalance: { increment: amount },
      },
      select: { coinBalance: true },
    });

    const transaction = await tx.coinTransaction.create({
      data: {
        userId,
        type,
        amount,
        balanceAfter: updatedUser.coinBalance,
        description,
        referenceId,
      },
    });

    return {
      newBalance: updatedUser.coinBalance,
      transaction,
    };
  });
}

export async function debitCoins(params: {
  userId: string;
  amount: number;
  type: CoinTransactionType;
  description: string;
  referenceId?: string;
}) {
  const { userId, amount, type, description, referenceId } = params;
  const safeAmount = Math.max(1, Math.round(amount));

  return await prisma.$transaction(async (tx) => {
    // Atomic conditional decrement guarantees coinBalance can never go negative under concurrency
    const updateRes = await tx.user.updateMany({
      where: {
        id: userId,
        coinBalance: { gte: safeAmount },
      },
      data: {
        coinBalance: { decrement: safeAmount },
      },
    });

    const latestUser = await tx.user.findUnique({
      where: { id: userId },
      select: { coinBalance: true },
    });

    if (updateRes.count === 0 || !latestUser || latestUser.coinBalance < 0) {
      throw new Error(
        `Insufficient coins. Balance is ${latestUser?.coinBalance ?? 0}, required ${safeAmount}.`
      );
    }

    const transaction = await tx.coinTransaction.create({
      data: {
        userId,
        type,
        amount: -Math.abs(safeAmount),
        balanceAfter: latestUser.coinBalance,
        description,
        referenceId,
      },
    });

    return {
      newBalance: latestUser.coinBalance,
      transaction,
    };
  });
}

export function getHostCommissionRate(level: HostLevel): {
  platformCommissionPercent: number;
  hostCutPercent: number;
} {
  switch (level) {
    case HostLevel.TOP:
      return { platformCommissionPercent: 5, hostCutPercent: 95 };
    case HostLevel.RISING:
      return { platformCommissionPercent: 7, hostCutPercent: 93 };
    case HostLevel.NEW:
    default:
      return { platformCommissionPercent: 10, hostCutPercent: 90 };
  }
}
