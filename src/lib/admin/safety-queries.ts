import { prisma } from "@/lib/prisma";

export interface AdminSafetyAlertRow {
  id: string;
  bookingId: string;
  bookingNumber: string;
  triggeredByName: string;
  triggeredByPhone: string | null;
  venueName: string;
  cityName: string;
  latitude: number | null;
  longitude: number | null;
  status: string;
  createdAt: string;
  resolvedAt: string | null;
}

export interface AdminGrievanceTicketRow {
  id: string;
  userName: string;
  userPhone: string | null;
  userEmail: string | null;
  category: string;
  subject: string;
  description: string;
  status: string;
  createdAt: string;
}

export interface AdminReviewRow {
  id: string;
  bookingNumber: string;
  memberName: string;
  hostName: string;
  companionId: string;
  score: number;
  comment: string | null;
  createdAt: string;
}

export interface SafetyConsoleData {
  alerts: AdminSafetyAlertRow[];
  tickets: AdminGrievanceTicketRow[];
  reviews: AdminReviewRow[];
}

export async function getSafetyConsoleData(): Promise<SafetyConsoleData> {
  const [alertsRaw, ticketsRaw, reviewsRaw] = await Promise.all([
    prisma.safetyAlert.findMany({
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 100,
      include: {
        triggeredBy: { select: { name: true, phone: true } },
        booking: {
          select: {
            bookingNumber: true,
            venueName: true,
            city: { select: { name: true } },
          },
        },
      },
    }),
    prisma.grievanceTicket.findMany({
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 100,
      include: {
        user: { select: { name: true, phone: true, email: true } },
      },
    }),
    prisma.reviewRating.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        booking: { select: { bookingNumber: true } },
        member: { select: { name: true, phone: true } },
        companion: { select: { displayName: true } },
      },
    }),
  ]);

  return {
    alerts: alertsRaw.map((a) => ({
      id: a.id,
      bookingId: a.bookingId,
      bookingNumber: a.booking.bookingNumber,
      triggeredByName: a.triggeredBy.name || a.triggeredBy.phone || "User",
      triggeredByPhone: a.triggeredBy.phone,
      venueName: a.booking.venueName,
      cityName: a.booking.city.name,
      latitude: a.latitude,
      longitude: a.longitude,
      status: a.status,
      createdAt: a.createdAt.toISOString(),
      resolvedAt: a.resolvedAt ? a.resolvedAt.toISOString() : null,
    })),
    tickets: ticketsRaw.map((t) => ({
      id: t.id,
      userName: t.user?.name || t.user?.phone || t.user?.email || "Anonymous",
      userPhone: t.user?.phone || null,
      userEmail: t.user?.email || null,
      category: t.category,
      subject: t.subject,
      description: t.description,
      status: t.status,
      createdAt: t.createdAt.toISOString(),
    })),
    reviews: reviewsRaw.map((r) => ({
      id: r.id,
      bookingNumber: r.booking.bookingNumber,
      memberName: r.member.name || r.member.phone || "Member",
      hostName: r.companion.displayName,
      companionId: r.companionId,
      score: r.score,
      comment: r.comment,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}
