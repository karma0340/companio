import { prisma } from "@/lib/prisma";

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
  platformFee: number;
  gstAmount: number;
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
      companion: { select: { userId: true, displayName: true, upiId: true } },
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

  return bookings.map((b) => {
    const redactedCount = b.chatMessages.filter((c) => c.isRedacted).length;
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
      totalAmount: Number(b.totalAmount),
      companionFee: Number(b.companionFee),
      platformFee: Number(b.platformFee),
      gstAmount: Number(b.gstAmount),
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
