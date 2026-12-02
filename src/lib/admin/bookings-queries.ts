import { prisma } from "@/lib/prisma";
import { getBookingMoneySplit } from "@/lib/escrow";
import { SETTLEMENT_HOLD_MS } from "@/lib/payouts";

export interface AdminBookingChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  content: string;
  isRedacted: boolean;
  redactionReason: string | null;
  sentAt: string;
}

export type BookingPayoutStage =
  | "ON_HOLD_MEETUP"
  | "SETTLING_48H"
  | "READY_FOR_PAYOUT"
  | "RELEASED"
  | "REFUNDED"
  | "DISPUTED";

export interface AdminBookingRow {
  id: string;
  bookingNumber: string;
  memberId: string;
  memberName: string;
  memberPhone: string | null;
  companionId: string;
  companionUserId: string;
  hostName: string;
  hostUpiId: string | null;
  cityName: string;
  activityTitle: string;
  scheduledDate: string;
  durationHours: number;
  venueName: string;
  venueAddress: string;
  totalAmount: number;
  companionFee: number;
  platformShare30: number;
  platformFee: number;
  gstAmount: number;
  estimatedGatewayFee: number;
  payoutStage: BookingPayoutStage;
  payoutUnlocksAt: string | null;
  isTestPayment: boolean;
  razorpayPaymentId: string | null;
  status: string;
  escrowStatus: string;
  verificationPin: string;
  hostScore: number | null;
  hostComment: string | null;
  pinVerifiedAt: string | null;
  sessionStartedAt: string | null;
  sessionEndedAt: string | null;
  hostAcceptanceDeadline: string;
  createdAt: string;
  chatCount: number;
  redactedChatCount: number;
  chats: AdminBookingChatMessage[];
}

export async function getBookingsConsoleData(): Promise<AdminBookingRow[]> {
  const bookings = await prisma.booking.findMany({
    where: {
      NOT: {
        bookingNumber: {
          startsWith: "CMP-SEED-",
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 150,
    include: {
      member: { select: { name: true, phone: true } },
      companion: {
        select: {
          userId: true,
          displayName: true,
          upiId: true,
          user: { select: { walletBalance: true } },
        },
      },
      city: { select: { name: true } },
      activity: { select: { title: true } },
      chatMessages: {
        orderBy: { sentAt: "asc" },
        include: {
          sender: { select: { name: true, role: true } },
        },
      },
    },
  });

  const nowMs = Date.now();

  return bookings.map((b) => {
    const redactedCount = b.chatMessages.filter((c) => c.isRedacted).length;
    const split = getBookingMoneySplit({
      totalAmount: Number(b.totalAmount),
      companionFee: Number(b.companionFee),
      platformFee: Number(b.platformFee),
      gstAmount: Number(b.gstAmount),
    });

    const endedAt = b.sessionEndedAt || b.updatedAt;
    const unlockMs = endedAt.getTime() + SETTLEMENT_HOLD_MS;
    let payoutStage: BookingPayoutStage = "ON_HOLD_MEETUP";
    if (b.escrowStatus === "REFUNDED_TO_MEMBER") {
      payoutStage = "REFUNDED";
    } else if (b.escrowStatus === "DISPUTED") {
      payoutStage = "DISPUTED";
    } else if (b.escrowStatus === "RELEASED_TO_HOST") {
      const hostWalletNow = Number(b.companion.user?.walletBalance || 0);
      if (hostWalletNow <= 0) {
        payoutStage = "RELEASED";
      } else if (nowMs >= unlockMs) {
        payoutStage = "READY_FOR_PAYOUT";
      } else {
        payoutStage = "SETTLING_48H";
      }
    }

    const payId = (b.razorpayPaymentId || "").trim().toLowerCase();

    return {
      id: b.id,
      bookingNumber: b.bookingNumber,
      memberId: b.memberId,
      memberName: b.member.name || b.member.phone || "Member",
      memberPhone: b.member.phone,
      companionId: b.companionId,
      companionUserId: b.companion.userId,
      hostName: b.companion.displayName,
      hostUpiId: b.companion.upiId,
      cityName: b.city.name,
      activityTitle: b.activity.title,
      scheduledDate: b.scheduledDate.toISOString(),
      durationHours: b.durationHours,
      venueName: b.venueName,
      venueAddress: b.venueAddress,
      totalAmount: split.total,
      companionFee: split.hostShare70,
      platformShare30: split.platformShare30,
      platformFee: split.netPlatformFee,
      gstAmount: split.gstInside30,
      estimatedGatewayFee: split.estimatedGatewayFee,
      payoutStage,
      payoutUnlocksAt: b.escrowStatus === "RELEASED_TO_HOST" ? new Date(unlockMs).toISOString() : null,
      isTestPayment: payId.startsWith("pay_mock_") || payId.startsWith("order_dev_"),
      razorpayPaymentId: b.razorpayPaymentId,
      status: b.status,
      escrowStatus: b.escrowStatus,
      verificationPin: b.verificationPin,
      hostScore: b.hostScore,
      hostComment: b.hostComment,
      pinVerifiedAt: b.pinVerifiedAt ? b.pinVerifiedAt.toISOString() : null,
      sessionStartedAt: b.sessionStartedAt ? b.sessionStartedAt.toISOString() : null,
      sessionEndedAt: b.sessionEndedAt ? b.sessionEndedAt.toISOString() : null,
      hostAcceptanceDeadline: b.hostAcceptanceDeadline.toISOString(),
      createdAt: b.createdAt.toISOString(),
      chatCount: b.chatMessages.length,
      redactedChatCount: redactedCount,
      chats: b.chatMessages.map((c) => ({
        id: c.id,
        senderId: c.senderId,
        senderName: c.sender.name || "User",
        senderRole: c.sender.role,
        content: c.content,
        isRedacted: c.isRedacted,
        redactionReason: c.redactionReason,
        sentAt: c.sentAt.toISOString(),
      })),
    };
  });
}
