"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { StatCard } from "@/components/admin/shared/stat-card";
import { StatusBadge } from "@/components/admin/shared/status-badge";
import { RevenueChart } from "@/components/admin/shared/revenue-chart";
import type { OverviewMetrics } from "@/lib/admin/overview-queries";

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function OverviewDashboard({ metrics }: { metrics: OverviewMetrics }) {
  const maxHostsInCity = Math.max(
    1,
    ...metrics.cityHubs.map((c) => c.hostsCount)
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-xl sm:rounded-2xl border-2 border-[#141414] bg-white p-3.5 sm:p-5 shadow-[2.5px_2.5px_0_#141414] md:flex-row md:items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#141414] bg-[#FFD23F] px-2.5 py-0.5 text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-[#141414]">
            <ShieldCheck className="h-3 w-3 sm:h-3.5 sm:w-3.5" strokeWidth={2.5} />
            Operations Cockpit
          </div>
          <h1 className="mt-1.5 sm:mt-2 font-display text-lg sm:text-2xl font-black tracking-tight text-[#141414]">
            Meetzy Club Control Center
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm font-medium text-[#5C5954]">
            Live overview across bookings escrow, host onboarding, UPI payouts, and safety moderation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/hosts"
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#141414] bg-white px-3 py-1.5 sm:py-2 text-xs font-extrabold text-[#141414] shadow-[2px_2px_0_#141414] whitespace-nowrap"
          >
            <UserCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2.2} />
            Apps ({metrics.pendingApplicationsCount})
          </Link>
          <Link
            href="/admin/payouts"
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#141414] bg-[#C6F432] px-3 py-1.5 sm:py-2 text-xs font-black text-[#141414] shadow-[2px_2px_0_#141414] whitespace-nowrap"
          >
            <Wallet className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2.2} />
            Payouts ({metrics.pendingPayoutsCount})
          </Link>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Gross Booking Volume"
          value={formatInr(metrics.totalGmv)}
          sublabel={`${metrics.totalBookingsCount} real bookings (${metrics.completedMeetupsCount} completed)`}
          badgeText="GMV"
          badgeTone="green"
          surface="lime"
        />
        <StatCard
          label="Platform Fee + Passes"
          value={formatInr(metrics.platformRevenue30Pct + metrics.passRevenue)}
          sublabel={`Fee: ${formatInr(metrics.platformRevenue30Pct)} | Passes: ${formatInr(metrics.passRevenue)}`}
          badgeText="REVENUE"
          badgeTone="indigo"
        />
        <StatCard
          label="Escrow Currently Held"
          value={formatInr(metrics.escrowHeldAmount)}
          sublabel={`${metrics.escrowHeldCount} active escrow holds | ${metrics.pendingBookingsCount} pending host`}
          badgeText="ESCROW"
          badgeTone="amber"
          surface="sunny"
        />
        <StatCard
          label="Pending Cashouts Queue"
          value={formatInr(metrics.pendingPayoutsAmount)}
          sublabel={`${metrics.pendingPayoutsCount} host withdrawal requests awaiting release`}
          badgeText={metrics.activeSafetyAlertsCount > 0 ? `${metrics.activeSafetyAlertsCount} SOS` : "PAYOUTS"}
          badgeTone={metrics.activeSafetyAlertsCount > 0 ? "rose" : "neutral"}
        />
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 8 cols: Chart + Recent Bookings */}
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border-2 border-[#141414] bg-white p-5 shadow-[3px_3px_0_#141414]">
            <div className="mb-3">
              <h3 className="font-display text-base font-black text-[#141414]">
                14-Day Booking Volume (INR)
              </h3>
              <p className="text-xs font-medium text-[#5C5954]">
                Daily gross booking value excluding seeded fixtures
              </p>
            </div>
            <RevenueChart points={metrics.revenueChartPoints} />
          </div>

          {/* Recent Bookings Table */}
          <div className="rounded-2xl border-2 border-[#141414] bg-white shadow-[3px_3px_0_#141414]">
            <div className="flex items-center justify-between border-b-2 border-[#141414] px-5 py-4">
              <div>
                <h3 className="font-display text-base font-black text-[#141414]">
                  Recent Real Bookings
                </h3>
                <p className="text-xs font-medium text-[#5C5954]">
                  Latest member-to-host bookings and current escrow states
                </p>
              </div>
              <Link
                href="/admin/bookings"
                className="inline-flex items-center gap-1 rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-1.5 text-xs font-extrabold text-[#141414] hover:bg-[#FFD23F]"
              >
                View All
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {metrics.recentBookings.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center">
                <CalendarClock className="h-7 w-7 text-[#5C5954]" />
                <p className="text-sm font-bold text-[#141414]">No real bookings recorded yet</p>
                <p className="text-xs text-[#5C5954]">
                  Customer bookings placed on Meetzy Club will appear here automatically.
                </p>
              </div>
            ) : (
              <>
                <div className="divide-y divide-[#141414]/15 md:hidden">
                  {metrics.recentBookings.map((b) => (
                    <div key={b.id} className="p-3.5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-mono text-xs font-black text-[#141414]">
                            {b.bookingNumber}
                          </div>
                          <div className="text-xs font-bold text-[#141414] mt-0.5">
                            {b.memberName} <span className="font-normal text-[#5C5954]">with {b.hostName}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono text-sm font-black tabular-nums">
                            {formatInr(b.totalAmount)}
                          </div>
                          <div className="text-[10px] text-[#5C5954]">
                            {b.cityName}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={b.status} />
                        <StatusBadge status={b.escrowStatus} />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b-2 border-[#141414] bg-[#FFF8EE] text-[11px] font-black uppercase tracking-wider text-[#5C5954]">
                        <th className="px-4 py-3">Booking</th>
                        <th className="px-4 py-3">Member & Host</th>
                        <th className="px-4 py-3">City / Activity</th>
                        <th className="px-4 py-3 text-right">Amount</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#141414]/15">
                      {metrics.recentBookings.map((b) => (
                        <tr key={b.id} className="hover:bg-[#FFF8EE]/70">
                          <td className="px-4 py-3 font-mono text-xs font-bold text-[#141414]">
                            {b.bookingNumber}
                            <div className="mt-0.5 text-[11px] font-normal text-[#5C5954]">
                              {new Date(b.scheduledDate).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                              })}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-bold text-[#141414]">{b.memberName}</div>
                            <div className="text-xs text-[#5C5954]">with {b.hostName}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-[#141414]">{b.cityName}</div>
                            <div className="text-xs text-[#5C5954]">{b.activityTitle}</div>
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[#141414]">
                            {formatInr(b.totalAmount)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-col items-start gap-1">
                              <StatusBadge status={b.status} />
                              <StatusBadge status={b.escrowStatus} />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right 4 cols: Attention Queue + Supply */}
        <div className="space-y-6 lg:col-span-4">
          {/* Attention Queue */}
          <div className="rounded-2xl border-2 border-[#141414] bg-white p-5 shadow-[3px_3px_0_#141414]">
            <h3 className="font-display text-base font-black text-[#141414]">
              Operational Queue
            </h3>
            <p className="mt-0.5 text-xs font-medium text-[#5C5954]">
              Items requiring operator review or settlement
            </p>

            <div className="mt-4 space-y-2.5">
              <Link
                href="/admin/safety"
                className={`flex items-center justify-between rounded-xl border-2 border-[#141414] px-3.5 py-2.5 transition-colors ${
                  metrics.activeSafetyAlertsCount > 0 ? "bg-[#FFE4E6]" : "bg-[#FFF8EE]"
                }`}
              >
                <span className="flex items-center gap-2 text-xs font-extrabold text-[#141414]">
                  <AlertTriangle className="h-4 w-4 text-[#E11D48]" />
                  Active SOS Alerts
                </span>
                <span className="rounded-lg border border-[#141414] bg-white px-2 py-0.5 text-xs font-black tabular-nums">
                  {metrics.activeSafetyAlertsCount}
                </span>
              </Link>

              <Link
                href="/admin/safety"
                className="flex items-center justify-between rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3.5 py-2.5 hover:bg-[#FEF3C7]"
              >
                <span className="flex items-center gap-2 text-xs font-extrabold text-[#141414]">
                  <CheckCircle2 className="h-4 w-4 text-[#D97706]" />
                  Open Grievance Tickets
                </span>
                <span className="rounded-lg border border-[#141414] bg-white px-2 py-0.5 text-xs font-black tabular-nums">
                  {metrics.openTicketsCount}
                </span>
              </Link>

              <Link
                href="/admin/hosts"
                className="flex items-center justify-between rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3.5 py-2.5 hover:bg-[#C6F432]/40"
              >
                <span className="flex items-center gap-2 text-xs font-extrabold text-[#141414]">
                  <UserCheck className="h-4 w-4 text-[#141414]" />
                  Pending Host Applications
                </span>
                <span className="rounded-lg border border-[#141414] bg-white px-2 py-0.5 text-xs font-black tabular-nums">
                  {metrics.pendingApplicationsCount}
                </span>
              </Link>

              <Link
                href="/admin/users"
                className="flex items-center justify-between rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3.5 py-2.5 hover:bg-[#E0E7FF]/60"
              >
                <span className="flex items-center gap-2 text-xs font-extrabold text-[#141414]">
                  <Users className="h-4 w-4 text-[#4338CA]" />
                  Platform Accounts
                </span>
                <span className="rounded-lg border border-[#141414] bg-white px-2 py-0.5 text-xs font-black tabular-nums">
                  {metrics.totalUsersCount}
                </span>
              </Link>
            </div>

            <div className="mt-4 rounded-xl border-2 border-dashed border-[#141414]/40 bg-[#FFF8EE] px-3.5 py-2.5 text-xs font-semibold text-[#5C5954]">
              Hosts Inventory: <strong className="text-[#141414]">{metrics.activeHostsCount} active</strong>{" "}
              ({metrics.genuineHostsCount} genuine / {metrics.seededHostsCount} managed)
            </div>
          </div>

          {/* Pending Cashouts Preview */}
          <div className="rounded-2xl border-2 border-[#141414] bg-white p-5 shadow-[3px_3px_0_#141414]">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-black text-[#141414]">
                Pending UPI Cashouts
              </h3>
              <Link
                href="/admin/payouts"
                className="text-xs font-black text-[#141414] underline"
              >
                Open Payouts
              </Link>
            </div>

            {metrics.pendingCashouts.length === 0 ? (
              <p className="mt-3 text-xs font-medium text-[#5C5954]">
                Zero pending withdrawal requests right now.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {metrics.pendingCashouts.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border border-[#141414] bg-[#FFF8EE] px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-bold text-[#141414]">{c.hostName}</div>
                      <div className="font-mono text-[11px] text-[#5C5954]">
                        {c.upiId || "No UPI set"}
                      </div>
                    </div>
                    <div className="font-mono font-black tabular-nums text-[#141414]">
                      {formatInr(c.amount)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* City Hubs Breakdown */}
          <div className="rounded-2xl border-2 border-[#141414] bg-white p-5 shadow-[3px_3px_0_#141414]">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 font-display text-base font-black text-[#141414]">
                <MapPin className="h-4 w-4" />
                City Hubs
              </h3>
              <Link href="/admin/settings" className="text-xs font-black text-[#141414] underline">
                Manage
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              {metrics.cityHubs.slice(0, 6).map((city) => {
                const widthPct = Math.max(8, Math.round((city.hostsCount / maxHostsInCity) * 100));
                return (
                  <div key={city.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#141414]">
                        {city.name}
                        {!city.isActive ? " (Paused)" : ""}
                      </span>
                      <span className="font-mono font-bold tabular-nums text-[#5C5954]">
                        {city.hostsCount} hosts | {city.bookingsCount} bkgs
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full border border-[#141414] bg-[#FFF8EE]">
                      <div
                        className={`h-full rounded-full ${city.isActive ? "bg-[#C6F432]" : "bg-[#E5E7EB]"}`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
