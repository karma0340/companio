import { prisma } from "@/lib/prisma";

export interface AdminHostRow {
  id: string;
  userId: string;
  displayName: string;
  maskedName: string;
  age: number;
  gender: string;
  avatarUrl: string;
  cityId: string;
  cityName: string;
  locality: string | null;
  bio: string;
  spokenLanguages: string[];
  acceptedActivities: string[];
  availabilitySlots: string[];
  preferredVenues: string[];
  hourlyRate: number;
  hostLevel: string;
  hostPackTier: string | null;
  completedMeetups: number;
  photoVerified: boolean;
  ratingAverage: number;
  totalReviews: number;
  isAvailable: boolean;
  upiId: string | null;
  upiVerified: boolean;
  isSeeded: boolean;
  isSuspended: boolean;
  isOnlineNow: boolean;
  lastActiveAt: string | null;
  phone: string | null;
  email: string | null;
  walletBalance: number;
  coinBalance: number;
  realBookingsCount: number;
}

export interface AdminHostApplicationRow {
  id: string;
  phone: string;
  fullName: string;
  city: string;
  locality: string | null;
  travelRadiusKm: number;
  hourlyRate: number;
  availabilitySlots: string[];
  preferredVenues: string[];
  packTier: string;
  upiId: string | null;
  aadhaarNumber: string | null;
  aadhaarDocUrl: string | null;
  aadhaarBackDocUrl: string | null;
  panDocUrl: string | null;
  selfieVideoUrl: string | null;
  totalAmountPaid: number;
  applicationFeePaid: boolean;
  screeningStatus: string;
  createdAt: string;
}

export interface AdminCityOption {
  id: string;
  name: string;
  slug: string;
}

export interface HostsConsoleData {
  hosts: AdminHostRow[];
  applications: AdminHostApplicationRow[];
  cities: AdminCityOption[];
}

export async function getHostsConsoleData(): Promise<HostsConsoleData> {
  const [companions, bookingCountsRaw, applications, cities] = await Promise.all([
    prisma.companion.findMany({
      orderBy: [{ user: { isSeeded: "asc" } }, { createdAt: "desc" }],
      select: {
        id: true,
        userId: true,
        displayName: true,
        maskedName: true,
        age: true,
        gender: true,
        avatarUrl: true,
        cityId: true,
        city: { select: { name: true } },
        locality: true,
        bio: true,
        spokenLanguages: true,
        acceptedActivities: true,
        availabilitySlots: true,
        preferredVenues: true,
        hourlyRate: true,
        hostLevel: true,
        hostPackTier: true,
        completedMeetups: true,
        photoVerified: true,
        ratingAverage: true,
        totalReviews: true,
        isAvailable: true,
        upiId: true,
        upiVerified: true,
        user: {
          select: {
            isSeeded: true,
            isSuspended: true,
            lastActiveAt: true,
            phone: true,
            email: true,
            walletBalance: true,
            coinBalance: true,
          },
        },
      },
    }),
    prisma.booking.groupBy({
      by: ["companionId"],
      where: {
        NOT: {
          bookingNumber: { startsWith: "CMP-SEED-" },
        },
      },
      _count: { id: true },
    }),
    prisma.hostApplication.findMany({
      orderBy: { createdAt: "desc" },
    }),
    prisma.city.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
  ]);

  const realCountByCompanion = new Map<string, number>();
  for (const row of bookingCountsRaw) {
    realCountByCompanion.set(row.companionId, row._count.id);
  }

  const onlineCutoffMs = Date.now() - 15 * 60 * 1000;

  return {
    hosts: companions.map((c) => {
      const lastActiveMs = c.user.lastActiveAt ? c.user.lastActiveAt.getTime() : 0;
      const isOnlineNow = Boolean(
        !c.user.isSeeded && !c.user.isSuspended && lastActiveMs >= onlineCutoffMs
      );
      return {
        id: c.id,
        userId: c.userId,
        displayName: c.displayName,
        maskedName: c.maskedName,
        age: c.age,
        gender: c.gender || "female",
        avatarUrl: c.avatarUrl,
        cityId: c.cityId,
        cityName: c.city.name,
        locality: c.locality,
        bio: c.bio,
        spokenLanguages: c.spokenLanguages,
        acceptedActivities: c.acceptedActivities,
        availabilitySlots: c.availabilitySlots,
        preferredVenues: c.preferredVenues,
        hourlyRate: Number(c.hourlyRate),
        hostLevel: c.hostLevel,
        hostPackTier: c.hostPackTier,
        completedMeetups: c.completedMeetups,
        photoVerified: c.photoVerified,
        ratingAverage: Number(c.ratingAverage),
        totalReviews: c.totalReviews,
        isAvailable: c.isAvailable,
        upiId: c.upiId,
        upiVerified: c.upiVerified,
        isSeeded: c.user.isSeeded,
        isSuspended: c.user.isSuspended,
        isOnlineNow,
        lastActiveAt: c.user.lastActiveAt ? c.user.lastActiveAt.toISOString() : null,
        phone: c.user.phone,
        email: c.user.email,
        walletBalance: Number(c.user.walletBalance),
        coinBalance: c.user.coinBalance,
        realBookingsCount: realCountByCompanion.get(c.id) || 0,
      };
    }),
    applications: applications.map((a) => ({
      id: a.id,
      phone: a.phone,
      fullName: a.fullName,
      city: a.city,
      locality: a.locality,
      travelRadiusKm: a.travelRadiusKm,
      hourlyRate: Number(a.hourlyRate),
      availabilitySlots: a.availabilitySlots,
      preferredVenues: a.preferredVenues,
      packTier: a.packTier,
      upiId: a.upiId,
      aadhaarNumber: a.aadhaarNumber,
      aadhaarDocUrl: a.aadhaarDocUrl,
      aadhaarBackDocUrl: a.aadhaarBackDocUrl,
      panDocUrl: a.panDocUrl,
      selfieVideoUrl: a.selfieVideoUrl,
      totalAmountPaid: Number(a.totalAmountPaid),
      applicationFeePaid: a.applicationFeePaid,
      screeningStatus: a.screeningStatus,
      createdAt: a.createdAt.toISOString(),
    })),
    cities,
  };
}
