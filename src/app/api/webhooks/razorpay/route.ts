import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay";
import { PASS_TIER_OPTIONS } from "@/lib/data";
import { PassTier } from "@/types";
import { creditCoins } from "@/lib/wallet";
import { CoinTransactionType, TransactionStatus, TransactionType } from "@prisma/client";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature");

    if (!signature) {
      return NextResponse.json({ error: "Missing webhook signature" }, { status: 400 });
    }

    const isValid = verifyRazorpayWebhookSignature(rawBody, signature);
    if (!isValid) {
      console.warn("[RAZORPAY WEBHOOK] Invalid signature rejected");
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    const event = JSON.parse(rawBody);
    const eventType = event.event;

    console.log(`[RAZORPAY WEBHOOK] Received event: ${eventType}`);

    if (eventType === "order.paid" || eventType === "payment.captured") {
      const paymentEntity = event.payload?.payment?.entity;
      const orderEntity = event.payload?.order?.entity;

      const orderId = paymentEntity?.order_id || orderEntity?.id;
      const paymentId = paymentEntity?.id;
      const notes = paymentEntity?.notes || orderEntity?.notes || {};
      const userId = notes.userId;

      if (userId && userId !== "guest") {
        try {
          if (notes.type === "COIN_TOPUP") {
            const paidInr = Math.round(Number(paymentEntity?.amount || orderEntity?.amount || 0)) / 100;
            const baseCoins = Number(notes.baseCoins) || Math.floor(paidInr);
            const payRef = paymentId || `wh_${orderId || Date.now()}`;

            const existingCoinTx = paymentId
              ? await prisma.coinTransaction.findFirst({
                  where: { referenceId: paymentId },
                })
              : null;

            if (!existingCoinTx && baseCoins > 0) {
              await creditCoins({
                userId,
                amount: baseCoins,
                type: CoinTransactionType.TOPUP,
                description: `Chat coins recharge (INR ${baseCoins}) [Webhook]`,
                referenceId: payRef,
              });
            }

            const existingFinancialTx = await prisma.transaction.findFirst({
              where: { gatewayTransactionId: payRef, type: TransactionType.COIN_TOPUP },
            });
            if (!existingFinancialTx && baseCoins > 0) {
              const inrAmount = paidInr > 0 ? paidInr : baseCoins;
              const baseNet = Math.round((inrAmount / 1.18) * 100) / 100;
              const gstInside = Math.round((inrAmount - baseNet) * 100) / 100;
              await prisma.transaction
                .create({
                  data: {
                    userId,
                    type: TransactionType.COIN_TOPUP,
                    amount: inrAmount,
                    feeAmount: gstInside,
                    netAmount: baseNet,
                    gateway: "RAZORPAY",
                    gatewayTransactionId: payRef,
                    notes: `Chat coins recharge (${baseCoins} coins, 100% platform) [Webhook]`,
                    isTest: payRef.startsWith("pay_mock_") || String(orderId || "").startsWith("order_dev_"),
                    status: "SUCCESS",
                  },
                })
                .catch((err) => console.warn("[RAZORPAY WEBHOOK COIN TX WARN]:", err));
            }
          } else if (notes.type === "HOST_REGISTRATION" || notes.escrowType === "meetup_70_30") {
            console.log(`[RAZORPAY WEBHOOK] Verified ${notes.type || notes.escrowType} payment ${paymentId} for user ${userId}`);
          } else if (notes.tier) {
            const tier = (notes.tier as PassTier) || "ONE_MONTH";
            const tierOption = PASS_TIER_OPTIONS.find((p) => p.tier === tier) || PASS_TIER_OPTIONS[0];
            const expiryDate = tierOption.durationDays
              ? new Date(Date.now() + tierOption.durationDays * 24 * 60 * 60 * 1000)
              : null;

            await prisma.user.update({
              where: { id: userId },
              data: {
                isUnlocked: true,
                activePassTier: tier as any,
                passExpiresAt: expiryDate,
              },
            });

            const existingPass =
              (paymentId
                ? await prisma.accessPass.findFirst({ where: { razorpayPaymentId: paymentId } })
                : null) ||
              (orderId
                ? await prisma.accessPass.findFirst({ where: { razorpayOrderId: orderId } })
                : null);

            if (existingPass) {
              await prisma.accessPass.update({
                where: { id: existingPass.id },
                data: {
                  status: "ACTIVE",
                  razorpayPaymentId: paymentId || existingPass.razorpayPaymentId,
                  validUntil: expiryDate,
                },
              });
            } else {
              await prisma.accessPass.create({
                data: {
                  userId,
                  tier: tier as any,
                  pricePaid: tierOption.price,
                  razorpayOrderId: orderId,
                  razorpayPaymentId: paymentId,
                  status: "ACTIVE",
                  validUntil: expiryDate,
                },
              });
            }

            const existingPassTx = paymentId
              ? await prisma.transaction.findFirst({
                  where: { gatewayTransactionId: paymentId, type: TransactionType.PASS_PURCHASE },
                })
              : null;
            if (!existingPassTx) {
              const baseNet = Math.round((tierOption.price / 1.18) * 100) / 100;
              const gstInside = Math.round((tierOption.price - baseNet) * 100) / 100;
              await prisma.transaction
                .create({
                  data: {
                    userId,
                    type: TransactionType.PASS_PURCHASE,
                    amount: tierOption.price,
                    feeAmount: gstInside,
                    netAmount: baseNet,
                    gateway: "RAZORPAY",
                    gatewayTransactionId: paymentId || orderId || `pass_wh_${Date.now()}`,
                    notes: `${tierOption.name} Pass (100% platform) [Webhook]`,
                    status: "SUCCESS",
                  },
                })
                .catch(() => {});
            }

            console.log(`[RAZORPAY WEBHOOK] Successfully unlocked pass for user ${userId}`);
          }
        } catch (dbErr) {
          console.error("[RAZORPAY WEBHOOK DB ERROR]:", dbErr);
        }
      }
    } else if (eventType === "payout.processed" || eventType === "payout.failed" || eventType === "payout.reversed") {
      const payoutEntity = event.payload?.payout?.entity;
      const payoutId = String(payoutEntity?.id || "").trim();
      const utr = payoutEntity?.utr ? String(payoutEntity.utr).trim() : null;
      const referenceTxId = payoutEntity?.reference_id ? String(payoutEntity.reference_id).trim() : null;

      if (payoutId || referenceTxId) {
        const cashoutTx = await prisma.transaction.findFirst({
          where: {
            OR: [
              ...(payoutId ? [{ gatewayTransactionId: payoutId }] : []),
              ...(referenceTxId ? [{ id: referenceTxId }] : []),
            ],
            type: "WALLET_CASHOUT",
          },
        });

        if (cashoutTx) {
          if (eventType === "payout.processed") {
            await prisma.$transaction(async (tx) => {
              await tx.transaction.update({
                where: { id: cashoutTx.id },
                data: {
                  status: "SUCCESS" as TransactionStatus,
                  gatewayTransactionId: utr || payoutId || cashoutTx.gatewayTransactionId,
                  failureReason: null,
                },
              });
              await tx.companion.updateMany({
                where: { userId: cashoutTx.userId },
                data: { upiVerified: true },
              });
            });
          } else if (cashoutTx.status !== "FAILED") {
            const failReason =
              payoutEntity?.status_details?.description ||
              payoutEntity?.failure_reason ||
              `RazorpayX ${eventType}`;
            // Compensate: atomically restore Host wallet balance once when payout fails or reverses
            await prisma.$transaction(async (tx) => {
              const updatedCount = await tx.transaction.updateMany({
                where: { id: cashoutTx.id, status: { not: "FAILED" } },
                data: {
                  status: "FAILED" as TransactionStatus,
                  failureReason: String(failReason).slice(0, 240),
                },
              });
              if (updatedCount.count > 0) {
                await tx.user.update({
                  where: { id: cashoutTx.userId },
                  data: { walletBalance: { increment: Number(cashoutTx.amount) } },
                });
              }
            });
          }
        }
      }
    } else if (eventType === "refund.processed") {
      const refundEntity = event.payload?.refund?.entity;
      const paymentId = String(refundEntity?.payment_id || "").trim();
      if (paymentId) {
        await prisma.transaction
          .updateMany({
            where: {
              gatewayTransactionId: paymentId,
              type: "ESCROW_DEPOSIT",
            },
            data: { status: "REFUNDED" },
          })
          .catch(() => {});
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[RAZORPAY WEBHOOK ERROR]:", error);
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
  }
}
