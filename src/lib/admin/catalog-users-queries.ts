import { prisma } from "@/lib/prisma";

export interface AdminUserRow {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  role: string;
  city: string | null;
  coinBalance: number;
  walletBalance: number;
  activePassTier: string | null;
  isKycVerified: boolean;
  isSuspended: boolean;
  isSeeded: boolean;
  createdAt: string;
  bookingsCount: number;
  hasCompanionProfile: boolean;
}

export interface AdminCityRow {
  id: string;
  name: string;
  slug: string;
  state: string;
  isActive: boolean;
  companionsCount: number;
  bookingsCount: number;
}

export interface AdminActivityRow {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  suggestedDuration: number;
  icon: string | null;
  bookingsCount: number;
}

export interface AdminAuditLogRow {
  id: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details: unknown;
  createdAt: string;
}

export interface SettingsConsoleData {
  cities: AdminCityRow[];
  activities: AdminActivityRow[];
  auditLogs: AdminAuditLogRow[];
}

export async function getUsersConsoleData(): Promise<AdminUserRow[]> {
  const users = await prisma.user.findMany({
    orderBy: [{ isSeeded: "asc" }, { createdAt: "desc" }],
    take: 250,
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      role: true,
      city: true,
      coinBalance: true,
      walletBalance: true,
      activePassTier: true,
      isKycVerified: true,
      isSuspended: true,
      isSeeded: true,
      createdAt: true,
      companion: { select: { id: true } },
      _count: { select: { memberBookings: true } },
    },
  });

  return users.map((u) => ({
    id: u.id,
    name: u.name || u.phone || u.email || "User",
    phone: u.phone,
    email: u.email,
    role: u.role,
    city: u.city,
    coinBalance: u.coinBalance,
    walletBalance: Number(u.walletBalance),
    activePassTier: u.activePassTier,
    isKycVerified: u.isKycVerified,
    isSuspended: u.isSuspended,
    isSeeded: u.isSeeded,
    createdAt: u.createdAt.toISOString(),
    bookingsCount: u._count.memberBookings,
    hasCompanionProfile: Boolean(u.companion),
  }));
}

export async function getSettingsConsoleData(): Promise<SettingsConsoleData> {
  const [citiesRaw, activitiesRaw, logsRaw] = await Promise.all([
    prisma.city.findMany({
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
      include: {
        _count: { select: { companions: true, bookings: true } },
      },
    }),
    prisma.activity.findMany({
      orderBy: { title: "asc" },
      include: {
        _count: { select: { bookings: true } },
      },
    }),
    prisma.adminAuditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 80,
    }),
  ]);

  return {
    cities: citiesRaw.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      state: c.state,
      isActive: c.isActive,
      companionsCount: c._count.companions,
      bookingsCount: c._count.bookings,
    })),
    activities: activitiesRaw.map((a) => ({
      id: a.id,
      title: a.title,
      slug: a.slug,
      description: a.description,
      suggestedDuration: a.suggestedDuration,
      icon: a.icon,
      bookingsCount: a._count.bookings,
    })),
    auditLogs: logsRaw.map((l) => ({
      id: l.id,
      adminEmail: l.adminEmail,
      action: l.action,
      targetType: l.targetType,
      targetId: l.targetId,
      details: l.details,
      createdAt: l.createdAt.toISOString(),
    })),
  };
}
