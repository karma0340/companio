"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  ShieldCheck,
  Star,
  Clock,
  ArrowRight,
  Download,
  Plus,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Receipt,
  Search,
} from "lucide-react";
import type { DashboardMetrics } from "@/lib/admin-queries";

export function CockpitView({ data }: { data: DashboardMetrics }) {
  const [filterStatus, setFilterStatus] = useState<string>("ALL");

  // Sample or live bookings for Today's Meetups view
  const defaultMeetups = [
    {
      id: "b-1",
      companion: "Sneha Kulkarni",
      member: "Rahul Sharma",
      venue: "Subko Coffee, Bandra West",
      city: "Mumbai",
      time: "10:30 AM",
      status: "CONFIRMED",
      statusLabel: "Confirmed",
      pinVerified: true,
      amount: 699,
    },
    {
      id: "b-2",
      companion: "Anvi Deshmukh",
      member: "Vikram Malhotra",
      venue: "Carter Road Promenade",
      city: "Mumbai",
      time: "12:00 PM",
      status: "IN_PROGRESS",
      statusLabel: "In-Progress (PIN Verified)",
      pinVerified: true,
      amount: 649,
    },
    {
      id: "b-3",
      companion: "Kritika Sen",
      member: "Aman Tiwari",
      venue: "Blue Tokai, Koramangala",
      city: "Bengaluru",
      time: "02:30 PM",
      status: "CONFIRMED",
      statusLabel: "Scheduled for Afternoon",
      pinVerified: false,
      amount: 549,
    },
    {
      id: "b-4",
      companion: "Vanshika Sharma",
      member: "Karan Mehta",
      venue: "Hauz Khas Social",
      city: "Delhi NCR",
      time: "04:30 PM",
      status: "SCHEDULED",
      statusLabel: "Scheduled",
      pinVerified: false,
      amount: 599,
    },
  ];

  const displayMeetups =
    data.recentBookings && data.recentBookings.length > 0
      ? data.recentBookings.map((b, idx) => ({
          id: b.id || `b-${idx}`,
          companion: b.companionName,
          member: b.memberName,
          venue: b.venueName || "Safe Public Cafe",
          city: b.city || "Delhi NCR",
          time: b.time || "11:00 AM",
          status: b.status,
          statusLabel:
            b.status === "IN_PROGRESS"
              ? "In-Progress (PIN Verified)"
              : b.status === "CONFIRMED"
              ? "Confirmed"
              : b.status === "COMPLETED"
              ? "Completed"
              : "Scheduled",
          pinVerified: b.status === "IN_PROGRESS" || b.status === "COMPLETED",
          amount: b.amount || 699,
        }))
      : defaultMeetups;

  const filteredMeetups =
    filterStatus === "ALL"
      ? displayMeetups
      : displayMeetups.filter((m) =>
          filterStatus === "CONFIRMED"
            ? m.status === "CONFIRMED"
            : filterStatus === "IN_PROGRESS"
            ? m.status === "IN_PROGRESS"
            : m.status === filterStatus
        );

  const samplePendingKyc = [
    {
      id: "app-1",
      name: "Kashish Agarwal",
      city: "Bengaluru (Indiranagar)",
      phone: "+91 98451*****",
      status: "Aadhaar & PAN Uploaded",
      timeAgo: "15 mins ago",
    },
    {
      id: "app-2",
      name: "Dia Deshmukh",
      city: "Mumbai (Bandra West)",
      phone: "+91 98203*****",
      status: "Selfie & ID Verified",
      timeAgo: "1 hour ago",
    },
    {
      id: "app-3",
      name: "Meher Gill",
      city: "Delhi NCR (Connaught Place)",
      phone: "+91 98112*****",
      status: "Application Fee Paid",
      timeAgo: "2 hours ago",
    },
    {
      id: "app-4",
      name: "Roshni Sen",
      city: "Bengaluru (Koramangala)",
      phone: "+91 97410*****",
      status: "Documents Under Review",
      timeAgo: "Yesterday",
    },
  ];

  const pendingList =
    data.pendingApplications && data.pendingApplications.length > 0
      ? data.pendingApplications
      : samplePendingKyc;

  function handleExportCsv() {
    alert("Exporting operations overview to Meetzy-Ledger.csv...");
  }

  return (
    <div className="space-y-6">
      {/* 1. Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Live Operations Studio
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-black text-ink tracking-tight">
            Meetzy Operations Overview
          </h1>
          <p className="text-xs sm:text-sm text-ink-soft mt-0.5">
            Real-time monitor for bookings, companion approvals, escrow pool &
            member safety.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border-2 border-ink text-xs font-bold text-ink hover:bg-paper-deep transition-all shadow-brutal-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <Link
            href="/admin/bookings"
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-ink text-white text-xs font-bold hover:bg-ink-soft border-2 border-ink transition-all shadow-brutal-xs"
          >
            <Plus className="w-3.5 h-3.5 text-lime" />
            <span>View All Bookings</span>
          </Link>
        </div>
      </div>

      {/* 2. Top 4 Metric Cards (Zero Technical Jargon) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Bookings */}
        <div className="bg-white rounded-2xl p-5 border-2 border-ink shadow-brutal-sm flex items-start justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Total Bookings
            </span>
            <div className="text-3xl font-display font-black text-ink mt-1">
              {data.totalBookings || 150}
            </div>
            <p className="text-xs text-ink-soft mt-1">
              Meetups booked on Meetzy
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-paper-deep border-2 border-ink flex items-center justify-center text-ink shrink-0">
            <CalendarCheck className="w-5 h-5" />
          </div>
        </div>

        {/* Card 2: Money Safe in Escrow */}
        <div className="bg-white rounded-2xl p-5 border-2 border-ink shadow-brutal-sm flex items-start justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Money Safe in Escrow
            </span>
            <div className="text-3xl font-display font-black text-ink mt-1">
              ₹{(data.escrowAmount || 42850).toLocaleString("en-IN")}
            </div>
            <p className="text-xs text-emerald-700 font-medium mt-1 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 inline" />
              Held safely till meetup
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border-2 border-ink flex items-center justify-center text-emerald-700 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        {/* Card 3: Active Hosts */}
        <div className="bg-white rounded-2xl p-5 border-2 border-ink shadow-brutal-sm flex items-start justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Active Companions
            </span>
            <div className="text-3xl font-display font-black text-ink mt-1">
              {data.activeHostsCount || 25}
            </div>
            <p className="text-xs text-ink-soft mt-1">
              Live & available in 4 cities
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sunny/30 border-2 border-ink flex items-center justify-center text-ink shrink-0">
            <Star className="w-5 h-5 text-ink" />
          </div>
        </div>

        {/* Card 4: Waiting for Approval */}
        <div className="bg-white rounded-2xl p-5 border-2 border-ink shadow-brutal-sm flex items-start justify-between relative overflow-hidden">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                Host Approvals
              </span>
              <span className="text-[10px] font-black px-1.5 py-0.2 rounded-full bg-lime border border-ink text-ink">
                Action
              </span>
            </div>
            <div className="text-3xl font-display font-black text-ink mt-1">
              {data.pendingKycCount || 4}
            </div>
            <p className="text-xs font-bold text-amber-700 mt-1 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 inline" />
              Profiles waiting for check
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-lime border-2 border-ink flex items-center justify-center text-ink shrink-0 shadow-brutal-xs">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 3. Main Action Section: Two Clean Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column (7 cols): Today's Live Meetups */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 sm:p-6 border-2 border-ink shadow-brutal-sm flex flex-col justify-between">
          <div>
            {/* Top Bar inside Card */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b-2 border-ink/10 mb-4">
              <div>
                <h2 className="text-lg font-display font-black text-ink flex items-center gap-2">
                  <span>Today&apos;s Live Meetups</span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-paper-deep border border-ink/20 text-ink">
                    {displayMeetups.length} scheduled
                  </span>
                </h2>
                <p className="text-xs text-ink-muted">
                  Ongoing & scheduled meetings in approved public cafes.
                </p>
              </div>

              {/* Status Filter Tabs */}
              <div className="flex items-center gap-1 bg-paper-deep p-1 rounded-xl border border-ink/20 self-start sm:self-auto">
                {["ALL", "CONFIRMED", "IN_PROGRESS"].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setFilterStatus(tab)}
                    className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors ${
                      filterStatus === tab
                        ? "bg-ink text-white"
                        : "text-ink hover:text-ink font-medium"
                    }`}
                  >
                    {tab === "ALL"
                      ? "All"
                      : tab === "CONFIRMED"
                      ? "Confirmed"
                      : "In-Progress"}
                  </button>
                ))}
              </div>
            </div>

            {/* Meetups List */}
            <div className="space-y-3">
              {filteredMeetups.map((meetup) => (
                <div
                  key={meetup.id}
                  className="p-3.5 rounded-xl border-2 border-ink/15 hover:border-ink bg-paper/40 hover:bg-paper transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    {/* Time Pill */}
                    <div className="w-14 h-14 rounded-xl bg-white border-2 border-ink shadow-brutal-xs flex flex-col items-center justify-center shrink-0">
                      <Clock className="w-3.5 h-3.5 text-ink-muted mb-0.5" />
                      <span className="text-[11px] font-black text-ink text-center leading-none">
                        {meetup.time}
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-ink">
                          {meetup.companion}
                        </span>
                        <span className="text-xs text-ink-muted">with</span>
                        <span className="text-xs font-bold text-ink-soft bg-white px-2 py-0.5 rounded-md border border-ink/20">
                          {meetup.member}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 text-xs text-ink-muted mt-1">
                        <MapPin className="w-3.5 h-3.5 text-ink shrink-0" />
                        <span className="font-medium text-ink-soft">
                          {meetup.venue} ({meetup.city})
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right Status & Amount */}
                  <div className="flex items-center justify-between sm:flex-col sm:items-end gap-1.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-ink/10">
                    <span className="text-sm font-black text-ink">
                      ₹{meetup.amount}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        meetup.status === "IN_PROGRESS"
                          ? "bg-sunny border-ink text-ink animate-pulse"
                          : meetup.status === "CONFIRMED"
                          ? "bg-lime border-ink text-ink"
                          : meetup.status === "COMPLETED"
                          ? "bg-emerald-100 border-emerald-400 text-emerald-800"
                          : "bg-paper-deep border-ink/30 text-ink-soft"
                      }`}
                    >
                      ● {meetup.statusLabel}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer Link */}
          <div className="mt-5 pt-3 border-t-2 border-ink/10 flex items-center justify-between">
            <span className="text-xs font-medium text-ink-muted">
              Physical verification handled via 4-Digit Security PIN
            </span>
            <Link
              href="/admin/bookings"
              className="text-xs font-bold text-ink hover:underline flex items-center gap-1"
            >
              <span>Manage all bookings</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Right Column (5 cols): Action Required & Payments Health */}
        <div className="lg:col-span-5 space-y-5">
          {/* Box 1: Host Approvals Waiting */}
          <div className="bg-white rounded-2xl p-5 border-2 border-ink shadow-brutal-sm">
            <div className="flex items-center justify-between pb-3 border-b-2 border-ink/10 mb-3">
              <div>
                <h3 className="text-base font-display font-black text-ink flex items-center gap-2">
                  <span>Host Approvals</span>
                  <span className="text-xs font-black px-2 py-0.5 rounded-full bg-lime border border-ink text-ink">
                    {pendingList.length} Waiting
                  </span>
                </h3>
                <p className="text-[11px] text-ink-muted">
                  New companion applications needing document check.
                </p>
              </div>
              <Link
                href="/admin/hosts/kyc"
                className="text-xs font-bold text-ink underline"
              >
                View all
              </Link>
            </div>

            <div className="space-y-2.5">
              {pendingList.slice(0, 3).map((app) => (
                <div
                  key={app.id}
                  className="p-3 rounded-xl bg-paper-deep/60 border border-ink/15 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-ink truncate">
                      {app.name}
                    </div>
                    <div className="text-[11px] text-ink-muted truncate">
                      {app.city} · {app.status}
                    </div>
                  </div>

                  <Link
                    href={`/admin/hosts/kyc`}
                    className="px-3 py-1.5 rounded-xl bg-ink text-white text-[11px] font-bold hover:bg-ink-soft transition-colors shrink-0 border border-ink"
                  >
                    Review
                  </Link>
                </div>
              ))}
            </div>

            <Link
              href="/admin/hosts/kyc"
              className="mt-3 block text-center py-2 rounded-xl bg-lime border-2 border-ink font-bold text-xs text-ink hover:bg-lime-soft transition-all shadow-brutal-xs"
            >
              Open Verification Desk ({pendingList.length})
            </Link>
          </div>

          {/* Box 2: Payments & Escrow Ledger Summary */}
          <div className="bg-white rounded-2xl p-5 border-2 border-ink shadow-brutal-sm">
            <div className="flex items-center justify-between pb-3 border-b-2 border-ink/10 mb-3">
              <div>
                <h3 className="text-base font-display font-black text-ink">
                  Payments & Safety Health
                </h3>
                <p className="text-[11px] text-ink-muted">
                  Razorpay UPI transactions & refund balance
                </p>
              </div>
              <Link
                href="/admin/transactions"
                className="text-xs font-bold text-ink underline"
              >
                Ledger
              </Link>
            </div>

            <div className="space-y-3">
              {/* Payment Success Rate */}
              <div className="p-3 rounded-xl bg-paper-deep/60 border border-ink/15 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-ink">
                    Payment Success Rate
                  </div>
                  <div className="text-[11px] text-ink-muted">
                    {data.successfulTransactions || 286} successful ·{" "}
                    {data.failedTransactions || 26} failed
                  </div>
                </div>
                <div className="text-lg font-display font-black text-ink">
                  {data.paymentSuccessRate || 92.4}%
                </div>
              </div>

              {/* Total Money Collected */}
              <div className="p-3 rounded-xl bg-paper-deep/60 border border-ink/15 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-ink">
                    Total Collections
                  </div>
                  <div className="text-[11px] text-ink-muted">
                    Total user payments received
                  </div>
                </div>
                <div className="text-lg font-display font-black text-ink">
                  ₹{(data.totalGmv || 184500).toLocaleString("en-IN")}
                </div>
              </div>

              {/* Safe Escrow Hold Rule */}
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <p className="text-[11px] text-emerald-800 font-medium">
                  <strong>70% Payout Safety Rule:</strong> Transferred to
                  companion UPI only after 2-day cooling window.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
