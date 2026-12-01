import React from 'react';
import { prisma } from '@/lib/prisma';
import { getAdminSession } from '@/lib/admin/auth';
import { AdminShell, AdminNavCounts } from '@/components/admin/shell/admin-shell';

export const dynamic = 'force-dynamic';

export default async function AdminPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSession();
  if (!session) {
    return <>{children}</>;
  }

  const [
    hostsCount,
    pendingApplicationsCount,
    pendingBookingsCount,
    pendingPayoutsCount,
    activeSosCount,
    openTicketsCount,
    usersCount,
  ] = await Promise.all([
    prisma.companion.count(),
    prisma.hostApplication.count({ where: { screeningStatus: { in: ['SUBMITTED', 'FEE_PAID', 'UNDER_REVIEW'] } } }),
    prisma.booking.count({
      where: {
        bookingNumber: { not: { startsWith: 'CMP-SEED-' } },
        status: 'PENDING_ACCEPTANCE',
      },
    }),
    prisma.transaction.count({ where: { type: 'WALLET_CASHOUT', status: 'PENDING' } }),
    prisma.safetyAlert.count({ where: { status: { in: ['ACTIVE', 'INVESTIGATING'] } } }),
    prisma.grievanceTicket.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
    prisma.user.count(),
  ]);

  const counts: AdminNavCounts = {
    hostsCount,
    pendingApplicationsCount,
    pendingBookingsCount,
    pendingPayoutsCount,
    activeSosCount,
    openTicketsCount,
    usersCount,
  };

  return (
    <AdminShell adminEmail={session.email} counts={counts}>
      {children}
    </AdminShell>
  );
}
