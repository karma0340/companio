"use client";

import { useState } from "react";
import {
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertTriangle,
  UserCheck,
  Calendar,
  ArrowUpRight,
  ChevronRight,
  ShieldAlert,
  Sparkles,
  MapPin,
  ExternalLink,
} from "lucide-react";
import { AdminTopbar } from "./admin-topbar";
import type { DashboardMetrics } from "@/lib/admin-queries";

export function CockpitView({ data }: { data: DashboardMetrics }) {
  const [selectedCity, setSelectedCity] = useState("all");
  const [period, setPeriod] = useState<"30" | "quarter" | "year">("30");

  return (
    <div className="space-y-6">
      {/* Global Topbar */}
      <AdminTopbar
        selectedCity={selectedCity}
        onCityChange={(c) => setSelectedCity(c)}
      />

      {/* Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#141416]">
            Good morning, Operations Lead
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7075] mt-0.5">
            Real-time overview of bookings, escrow velocity, and host verifications across India.
          </p>
        </div>
      </div>

      {/* 1. Top Metrics Row (Image 1 LeaseFlow inspired) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
        {/* Metric 1: New Leads / Bookings */}
        <div className="bg-white rounded-3xl p-4 shadow-[0_2px_8px_rgba(0,0,0,0.03)] border border-[#E2E2DF]/80 flex flex-col justify-between">
          <div className="text-[11px] font-semibold text-[#6B7075] uppercase tracking-wider">
            Total Bookings
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-bold text-[#141416] tracking-tight">
              {data.totalBookings || 84}
            </span>
            <span className="text-[11px] font-semibold text-emerald-600 flex items-center">
              <ArrowUpRight className="w-3 h-3" /> 12%
            </span>
          </div>
        </div>

        {/* Metric 2: Active Meetups */}
        <div className="bg-white rounded-3xl p-4 shadow-[0_2px_8px_rgba(0,0,0,0.03)] border border-[#E2E2DF]/80 flex flex-col justify-between">
          <div className="text-[11px] font-semibold text-[#6B7075] uppercase tracking-wider">
            In-Progress
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-bold text-[#141416] tracking-tight">
              {data.activeBookings || 12}
            </span>
            <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse" title="Live Sessions" />
          </div>
        </div>

        {/* Metric 3: Scheduled Today */}
        <div className="bg-white rounded-3xl p-4 shadow-[0_2px_8px_rgba(0,0,0,0.03)] border border-[#E2E2DF]/80 flex flex-col justify-between">
          <div className="text-[11px] font-semibold text-[#6B7075] uppercase tracking-wider">
            Scheduled Today
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-bold text-[#141416] tracking-tight">
              {data.scheduledTodayBookings || 6}
            </span>
            <span className="text-[11px] font-semibold text-[#6B7075]">
              4 cities
            </span>
          </div>
        </div>

        {/* Metric 4: KYC Applications */}
        <div className="bg-white rounded-3xl p-4 shadow-[0_2px_8px_rgba(0,0,0,0.03)] border border-[#E2E2DF]/80 flex flex-col justify-between">
          <div className="text-[11px] font-semibold text-[#6B7075] uppercase tracking-wider">
            Host Applicants
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-bold text-[#141416] tracking-tight">
              {data.activeHostsCount || 25}
            </span>
            <span className="text-[11px] font-semibold text-emerald-600 flex items-center">
              <ArrowUpRight className="w-3 h-3" /> 4
            </span>
          </div>
        </div>

        {/* Metric 5: Pending Review */}
        <div className="bg-white rounded-3xl p-4 shadow-[0_2px_8px_rgba(0,0,0,0.03)] border border-[#E2E2DF]/80 flex flex-col justify-between">
          <div className="text-[11px] font-semibold text-[#6B7075] uppercase tracking-wider">
            Pending KYC
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-bold text-[#141416] tracking-tight">
              {data.pendingKycCount || 4}
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#E2F952] text-[#111111]">
              Needs Ops
            </span>
          </div>
        </div>

        {/* Metric 6: Active Passes */}
        <div className="bg-white rounded-3xl p-4 shadow-[0_2px_8px_rgba(0,0,0,0.03)] border border-[#E2E2DF]/80 flex flex-col justify-between">
          <div className="text-[11px] font-semibold text-[#6B7075] uppercase tracking-wider">
            Active Passes
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-bold text-[#141416] tracking-tight">
              {data.activePassesCount || 68}
            </span>
            <span className="text-[11px] font-semibold text-[#6B7075]">
              Members
            </span>
          </div>
        </div>

        {/* Metric 7: SIGNATURE PARROT HIGHLIGHT CARD (Image 1 LeaseFlow inspired) */}
        <div className="bg-[#E2F952] rounded-3xl p-4 shadow-[0_4px_16px_rgba(226,249,82,0.35)] border border-[#D4F639] flex flex-col justify-between col-span-2 sm:col-span-1">
          <div className="text-[11px] font-bold text-[#111111] uppercase tracking-wider">
            Payment Success (PSR)
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-black text-[#111111] tracking-tight">
              {data.paymentSuccessRate}%
            </span>
            <span className="text-[11px] font-bold text-[#111111] flex items-center">
              <ArrowUpRight className="w-3 h-3" /> 1.8%
            </span>
          </div>
        </div>
      </div>

      {/* 2. Meetup Pipeline Funnel (Image 1 LeaseFlow inspired) */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-[#E2E2DF]/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-4 border-b border-[#E2E2DF]/60 gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#141416] tracking-tight">
              Meetup Pipeline
            </h2>
            <p className="text-xs text-[#6B7075]">
              Real-time conversion progression from booking request to settlement · All cities
            </p>
          </div>

          {/* Period Toggle (Image 1 style) */}
          <div className="flex items-center gap-1 bg-[#E4E4E1]/50 p-1 rounded-full border border-[#E2E2DF]">
            <button
              onClick={() => setPeriod("30")}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                period === "30"
                  ? "bg-[#111111] text-white shadow-sm"
                  : "text-[#6B7075] hover:text-[#111111]"
              }`}
            >
              30 days
            </button>
            <button
              onClick={() => setPeriod("quarter")}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                period === "quarter"
                  ? "bg-[#111111] text-white shadow-sm"
                  : "text-[#6B7075] hover:text-[#111111]"
              }`}
            >
              Quarter
            </button>
            <button
              onClick={() => setPeriod("year")}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                period === "year"
                  ? "bg-[#111111] text-white shadow-sm"
                  : "text-[#6B7075] hover:text-[#111111]"
              }`}
            >
              Year
            </button>
          </div>
        </div>

        {/* Pipeline Stages Cards Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* Stage 1: Requested */}
          <div className="bg-[#ECECE9]/40 rounded-2xl p-3.5 border border-[#E2E2DF]/80 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#E2F952] text-[#111111]">
                Requested
              </span>
              <span className="text-[10px] font-semibold text-[#6B7075]">100%</span>
            </div>
            {/* Striped / Hatched Progress Bar Fill */}
            <div className="w-full h-8 rounded-xl bg-white border border-[#E2E2DF] overflow-hidden my-2 flex items-center px-1">
              <div
                className="h-6 w-full rounded-lg"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(45deg, #E4E4E1, #E4E4E1 6px, #FFFFFF 6px, #FFFFFF 12px)",
                }}
              />
            </div>
            <div className="mt-1">
              <span className="text-lg font-bold text-[#141416]">128</span>
              <span className="text-[10px] text-[#6B7075] ml-1">requests</span>
            </div>
          </div>

          {/* Stage 2: Host Accepted */}
          <div className="bg-[#ECECE9]/40 rounded-2xl p-3.5 border border-[#E2E2DF]/80 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-[#6B7075] flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Accepted
              </span>
              <span className="text-[10px] font-semibold text-[#6B7075]">62% &gt;</span>
            </div>
            <div className="w-full h-8 rounded-xl bg-white border border-[#E2E2DF] overflow-hidden my-2 flex items-center px-1">
              <div
                className="h-6 w-[78%] rounded-lg"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(45deg, #E4E4E1, #E4E4E1 6px, #FFFFFF 6px, #FFFFFF 12px)",
                }}
              />
            </div>
            <div className="mt-1">
              <span className="text-lg font-bold text-[#141416]">79</span>
              <span className="text-[10px] text-[#6B7075] ml-1">meetups</span>
            </div>
          </div>

          {/* Stage 3: PIN Verified */}
          <div className="bg-[#ECECE9]/40 rounded-2xl p-3.5 border border-[#E2E2DF]/80 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-[#6B7075] flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-500" /> PIN Verified
              </span>
              <span className="text-[10px] font-semibold text-[#6B7075]">58% &gt;</span>
            </div>
            <div className="w-full h-8 rounded-xl bg-white border border-[#E2E2DF] overflow-hidden my-2 flex items-center px-1">
              <div
                className="h-6 w-[58%] rounded-lg"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(45deg, #E4E4E1, #E4E4E1 6px, #FFFFFF 6px, #FFFFFF 12px)",
                }}
              />
            </div>
            <div className="mt-1">
              <span className="text-lg font-bold text-[#141416]">46</span>
              <span className="text-[10px] text-[#6B7075] ml-1">started</span>
            </div>
          </div>

          {/* Stage 4: In Progress */}
          <div className="bg-[#ECECE9]/40 rounded-2xl p-3.5 border border-[#E2E2DF]/80 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-[#6B7075] flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> In Session
              </span>
              <span className="text-[10px] font-semibold text-[#6B7075]">52% &gt;</span>
            </div>
            <div className="w-full h-8 rounded-xl bg-white border border-[#E2E2DF] overflow-hidden my-2 flex items-center px-1">
              <div
                className="h-6 w-[42%] rounded-lg"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(45deg, #E4E4E1, #E4E4E1 6px, #FFFFFF 6px, #FFFFFF 12px)",
                }}
              />
            </div>
            <div className="mt-1">
              <span className="text-lg font-bold text-[#141416]">24</span>
              <span className="text-[10px] text-[#6B7075] ml-1">live now</span>
            </div>
          </div>

          {/* Stage 5: Completed */}
          <div className="bg-[#ECECE9]/40 rounded-2xl p-3.5 border border-[#E2E2DF]/80 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-[#6B7075] flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" /> Completed
              </span>
              <span className="text-[10px] font-semibold text-[#6B7075]">63% &gt;</span>
            </div>
            <div className="w-full h-8 rounded-xl bg-white border border-[#E2E2DF] overflow-hidden my-2 flex items-center px-1">
              <div
                className="h-6 w-[32%] rounded-lg"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(45deg, #E4E4E1, #E4E4E1 6px, #FFFFFF 6px, #FFFFFF 12px)",
                }}
              />
            </div>
            <div className="mt-1">
              <span className="text-lg font-bold text-[#141416]">15</span>
              <span className="text-[10px] text-[#6B7075] ml-1">reviewed</span>
            </div>
          </div>

          {/* Stage 6: Payout Settled (Image 1 style Leased badge) */}
          <div className="bg-[#111111] rounded-2xl p-3.5 text-white flex flex-col justify-between shadow-md">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#262626] text-[#E2F952]">
                T+2 Settled
              </span>
              <span className="text-[10px] font-semibold text-[#94999E]">73% &gt;</span>
            </div>
            {/* Solid Parrot Line Indicator */}
            <div className="w-full h-8 rounded-xl bg-[#222222] overflow-hidden my-2 flex items-center px-1">
              <div className="h-4 w-[65%] rounded-md bg-[#E2F952]" />
            </div>
            <div className="mt-1">
              <span className="text-lg font-bold text-white">11</span>
              <span className="text-[10px] text-[#94999E] ml-1">₹7,689 paid</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Three-Column Action Grid (Image 1 LeaseFlow inspired) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left Column: Today's Scheduled Meetups */}
        <div className="bg-white rounded-3xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-[#E2E2DF]/80 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#E2E2DF]/60">
              <h3 className="text-sm font-bold text-[#141416]">Today's Meetups</h3>
              <a
                href="/admin/bookings"
                className="text-xs font-semibold text-[#6B7075] hover:text-[#111111] flex items-center gap-0.5"
              >
                All meetups <ChevronRight className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="space-y-3.5">
              {data.recentBookings.length > 0 ? (
                data.recentBookings.map((b) => (
                  <div key={b.id} className="flex items-start justify-between text-xs">
                    <div>
                      <div className="font-bold text-[#141416] flex items-center gap-2">
                        <span className="text-[#6B7075] font-mono">{b.time}</span>
                        <span>{b.companionName}</span>
                      </div>
                      <div className="text-[11px] text-[#6B7075] mt-0.5">
                        {b.venueName} · {b.city}
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        b.status === "IN_PROGRESS"
                          ? "bg-sky-50 text-sky-700 font-bold"
                          : "bg-[#E4E4E1] text-[#141416]"
                      }`}
                    >
                      ● {b.status === "IN_PROGRESS" ? "In-Session" : "Confirmed"}
                    </span>
                  </div>
                ))
              ) : (
                <>
                  <div className="flex items-start justify-between text-xs">
                    <div>
                      <div className="font-bold text-[#141416] flex items-center gap-2">
                        <span className="text-[#6B7075] font-mono">10:30 AM</span>
                        <span>Sneha Kulkarni</span>
                      </div>
                      <div className="text-[11px] text-[#6B7075] mt-0.5">
                        Subko Coffee · Bandra West, Mumbai
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#E4E4E1] text-[#141416]">
                      ● Confirmed
                    </span>
                  </div>

                  <div className="flex items-start justify-between text-xs">
                    <div>
                      <div className="font-bold text-[#141416] flex items-center gap-2">
                        <span className="text-[#6B7075] font-mono">12:00 PM</span>
                        <span>Anvi Deshmukh</span>
                      </div>
                      <div className="text-[11px] text-[#6B7075] mt-0.5">
                        Carter Road Promenade · Mumbai
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 font-bold">
                      ● In-Session
                    </span>
                  </div>

                  <div className="flex items-start justify-between text-xs">
                    <div>
                      <div className="font-bold text-[#141416] flex items-center gap-2">
                        <span className="text-[#6B7075] font-mono">2:30 PM</span>
                        <span>Kritika Sen</span>
                      </div>
                      <div className="text-[11px] text-[#6B7075] mt-0.5">
                        Blue Tokai · Koramangala, Bengaluru
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#E4E4E1] text-[#141416]">
                      ● Scheduled
                    </span>
                  </div>

                  <div className="flex items-start justify-between text-xs">
                    <div>
                      <div className="font-bold text-[#141416] flex items-center gap-2">
                        <span className="text-[#6B7075] font-mono">4:30 PM</span>
                        <span>Vanshika Sharma</span>
                      </div>
                      <div className="text-[11px] text-[#6B7075] mt-0.5">
                        Hauz Khas Social · South Delhi
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#E4E4E1] text-[#141416]">
                      ● Confirmed
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Open Slots Pill Container (Image 1 style) */}
          <div className="mt-5 pt-3.5 border-t border-[#E2E2DF]/60">
            <div className="text-[10px] font-bold text-[#6B7075] uppercase tracking-wider mb-2">
              Popular Open Slots Today
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-xl bg-[#E4E4E1]/50 text-[#141416]">
                + 1:00 PM
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-xl bg-[#E4E4E1]/50 text-[#141416]">
                + 3:30 PM
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-xl bg-[#E4E4E1]/50 text-[#141416]">
                + 5:00 PM
              </span>
            </div>
          </div>
        </div>

        {/* Middle Column: Host KYC Applications to Review (Parrot Badge '4 waiting') */}
        <div className="bg-white rounded-3xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-[#E2E2DF]/80 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#E2E2DF]/60">
              <h3 className="text-sm font-bold text-[#141416]">Host KYC to Review</h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E2F952] text-[#111111]">
                {data.pendingKycCount || 4} waiting
              </span>
            </div>

            <div className="space-y-3.5">
              {/* Item 1 */}
              <div className="p-3 rounded-2xl bg-[#ECECE9]/40 border border-[#E2E2DF]/80">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-[#111111] text-white text-[11px] font-bold flex items-center justify-center">
                      KA
                    </div>
                    <div>
                      <div className="font-bold text-xs text-[#141416]">Kashish Agarwal</div>
                      <div className="text-[10px] text-[#6B7075]">Indiranagar, Bengaluru</div>
                    </div>
                  </div>
                  <a
                    href="/admin/hosts/kyc"
                    className="px-2.5 py-1 rounded-xl bg-white border border-[#E2E2DF] text-[11px] font-semibold text-[#141416] hover:bg-[#111111] hover:text-white transition-all shadow-xs"
                  >
                    Review
                  </a>
                </div>
                <div className="flex items-center gap-1.5 mt-2.5 text-[10px]">
                  <span className="px-1.5 py-0.5 rounded bg-[#E2F952]/50 text-[#111111] font-semibold">
                    ⚡ Aadhaar & PAN Match
                  </span>
                  <span className="text-[#6B7075] ml-auto">4 min ago</span>
                </div>
              </div>

              {/* Item 2 */}
              <div className="p-3 rounded-2xl bg-[#ECECE9]/40 border border-[#E2E2DF]/80">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-[#E4E4E1] text-[#111111] text-[11px] font-bold flex items-center justify-center">
                      DD
                    </div>
                    <div>
                      <div className="font-bold text-xs text-[#141416]">Dia Deshmukh</div>
                      <div className="text-[10px] text-[#6B7075]">Bandra, Mumbai</div>
                    </div>
                  </div>
                  <a
                    href="/admin/hosts/kyc"
                    className="px-2.5 py-1 rounded-xl bg-white border border-[#E2E2DF] text-[11px] font-semibold text-[#141416] hover:bg-[#111111] hover:text-white transition-all shadow-xs"
                  >
                    Review
                  </a>
                </div>
                <div className="flex items-center gap-1.5 mt-2.5 text-[10px]">
                  <span className="px-1.5 py-0.5 rounded bg-[#E2F952]/50 text-[#111111] font-semibold">
                    ⚡ Face Match 94%
                  </span>
                  <span className="text-[#6B7075] ml-auto">12 min ago</span>
                </div>
              </div>

              {/* Item 3 */}
              <div className="p-3 rounded-2xl bg-[#ECECE9]/40 border border-[#E2E2DF]/80">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-[#E4E4E1] text-[#111111] text-[11px] font-bold flex items-center justify-center">
                      RM
                    </div>
                    <div>
                      <div className="font-bold text-xs text-[#141416]">Rohan Malhotra</div>
                      <div className="text-[10px] text-[#6B7075]">South Delhi</div>
                    </div>
                  </div>
                  <a
                    href="/admin/hosts/kyc"
                    className="px-2.5 py-1 rounded-xl bg-white border border-[#E2E2DF] text-[11px] font-semibold text-[#141416] hover:bg-[#111111] hover:text-white transition-all shadow-xs"
                  >
                    Review
                  </a>
                </div>
                <div className="flex items-center gap-1.5 mt-2.5 text-[10px]">
                  <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
                    ✓ Fee ₹113 Paid
                  </span>
                  <span className="text-[#6B7075] ml-auto">28 min ago</span>
                </div>
              </div>
            </div>
          </div>

          <a
            href="/admin/hosts/kyc"
            className="w-full text-center py-2.5 mt-4 rounded-2xl bg-[#111111] text-white text-xs font-semibold hover:bg-[#222222] transition-colors"
          >
            Open All Applications
          </a>
        </div>

        {/* Right Column: Operational Alert Cards (Image 1 style) */}
        <div className="bg-white rounded-3xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-[#E2E2DF]/80 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#E2E2DF]/60">
              <h3 className="text-sm font-bold text-[#141416]">Operational Watch</h3>
              <span className="text-[10px] font-mono text-[#6B7075]">Auto-Updating</span>
            </div>

            <div className="space-y-3">
              {/* Card 1: Missing Documents */}
              <div className="p-3.5 rounded-2xl bg-amber-50/50 border border-amber-200/60 text-xs">
                <div className="flex items-center justify-between font-bold text-amber-900 mb-1">
                  <span className="flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    Missing KYC Documents
                  </span>
                  <span className="text-[10px] font-mono">2 &gt;</span>
                </div>
                <div className="text-[11px] text-[#6B7075] space-y-1 mt-1.5">
                  <div className="flex justify-between">
                    <span>Tara Sengupta (Delhi)</span>
                    <span className="font-semibold text-amber-700">PAN Card Blurry</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Navya Joshi (Mumbai)</span>
                    <span className="font-semibold text-amber-700">Aadhaar Back Missing</span>
                  </div>
                </div>
              </div>

              {/* Card 2: Pass Renewals */}
              <div className="p-3.5 rounded-2xl bg-[#ECECE9]/50 border border-[#E2E2DF] text-xs">
                <div className="flex items-center justify-between font-bold text-[#141416] mb-1">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#6B7075]" />
                    Passes Expiring Soon
                  </span>
                  <span className="text-[10px] font-mono">3 &gt;</span>
                </div>
                <div className="text-[11px] text-[#6B7075] space-y-1 mt-1.5">
                  <div className="flex justify-between">
                    <span>Amitabh K. (1-Month)</span>
                    <span className="font-semibold text-[#141416]">2 days left</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Siddharth P. (3-Month)</span>
                    <span className="font-semibold text-[#141416]">5 days left</span>
                  </div>
                </div>
              </div>

              {/* Card 3: 12h SLA Warning */}
              <div className="p-3.5 rounded-2xl bg-sky-50/50 border border-sky-200/60 text-xs">
                <div className="flex items-center justify-between font-bold text-sky-900 mb-1">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-sky-600" />
                    Escrow Pool Reserve
                  </span>
                  <span className="font-bold text-sky-700">₹42,850</span>
                </div>
                <div className="text-[11px] text-[#6B7075] mt-1">
                  Zero pending chargebacks or disputes recorded today.
                </div>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[#E4E4E1]/40 border border-[#E2E2DF] text-center text-xs text-[#6B7075]">
            Need immediate intervention? Check <a href="/admin/safety/alerts" className="font-semibold text-[#111111] underline">Emergency SOS</a>.
          </div>
        </div>
      </div>
    </div>
  );
}
