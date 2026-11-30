"use client";

import { useState } from "react";
import {
  FileText,
  CheckCircle2,
  Folder,
  Clock,
  Download,
  Plus,
  Search,
  ExternalLink,
  Edit2,
  Calendar,
  Share2,
  ArrowUpRight,
} from "lucide-react";
import type { DashboardMetrics } from "@/lib/admin-queries";

export function CockpitView({ data }: { data: DashboardMetrics }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeDateRange, setActiveDateRange] = useState("Jan - Jun");

  const recentMeetups = [
    {
      id: "b-1",
      title: "Growth Discussion & Coffee",
      companion: "Sneha Kulkarni",
      venue: "Subko Coffee, Bandra",
      member: "James Walker",
      memberAvatar: "JW",
      date: "Today, 10:30 AM",
      status: "Confirmed",
      amount: "₹699",
    },
    {
      id: "b-2",
      title: "Sunset Walk & Photography",
      companion: "Anvi Deshmukh",
      venue: "Carter Road Promenade",
      member: "Sarah Chen",
      memberAvatar: "SC",
      date: "Today, 12:00 PM",
      status: "In-Session",
      amount: "₹649",
    },
    {
      id: "b-3",
      title: "Design Research & Cold Brew",
      companion: "Kritika Sen",
      venue: "Blue Tokai, Koramangala",
      member: "Michael Johnson",
      memberAvatar: "MJ",
      date: "Tomorrow, 2:30 PM",
      status: "Scheduled",
      amount: "₹549",
    },
    {
      id: "b-4",
      title: "Architecture Walk & Books",
      companion: "Vanshika Sharma",
      venue: "Hauz Khas Social",
      member: "Emily Davis",
      memberAvatar: "ED",
      date: "Tomorrow, 4:30 PM",
      status: "Confirmed",
      amount: "₹599",
    },
    {
      id: "b-5",
      title: "Branding Strategy Banter",
      companion: "Kiara Mehta",
      venue: "Prithvi Cafe, Juhu",
      member: "David Lee",
      memberAvatar: "DL",
      date: "2 Dec, 11:00 AM",
      status: "Completed",
      amount: "₹599",
    },
  ];

  const cityHubs = [
    {
      city: "Delhi NCR",
      slug: "delhi",
      hostsCount: 8,
      avgRate: "₹599/hr",
      description: "Hauz Khas, Khan Market, Connaught Place & Aerocity.",
      status: "Active",
      avatars: ["AS", "MS", "KD"],
    },
    {
      city: "Mumbai",
      slug: "mumbai",
      hostsCount: 8,
      avgRate: "₹649/hr",
      description: "Bandra West, Colaba, Juhu, Pali Hill & BKC.",
      status: "Active",
      avatars: ["SK", "AD", "KM"],
    },
    {
      city: "Bengaluru",
      slug: "bengaluru",
      hostsCount: 3,
      avgRate: "₹549/hr",
      description: "Koramangala, Indiranagar, HSR Layout & Church St.",
      status: "Active",
      avatars: ["KS", "PB", "AB"],
    },
    {
      city: "Chandigarh",
      slug: "chandigarh",
      hostsCount: 3,
      avgRate: "₹499/hr",
      description: "Sector 17, Sector 35 & Sukhna Lake.",
      status: "Active",
      avatars: ["TC", "SC", "VC"],
    },
  ];

  return (
    <div className="space-y-5 selection:bg-[#E2F952] selection:text-[#111111]">
      {/* 1. Header (Lunor style) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-1 gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-[#94999E] font-medium mb-1">
            <span className="w-2 h-2 rounded-full bg-[#111111]" />
            <span>Dashboard</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#141416]">
            Welcome back, Super Admin!
          </h1>
        </div>

        <div className="flex flex-col sm:items-end gap-1">
          <div className="flex items-center gap-2">
            <button
              onClick={() => alert("Exporting transaction & booking records to CSV...")}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-[#E2E2DF] text-xs font-semibold text-[#141416] hover:bg-[#ECECE9]/60 transition-colors shadow-xs"
            >
              <Download className="w-3.5 h-3.5 text-[#6B7075]" />
              <span>Export</span>
            </button>
            <a
              href="/admin/bookings"
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#111111] hover:bg-[#222222] text-white text-xs font-semibold shadow-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Meetup</span>
            </a>
          </div>
          <span className="text-[11px] text-[#94999E] mt-0.5">Last updated: Just now</span>
        </div>
      </div>

      {/* 2. Top Metric Cards (Exact Lunor 4-Card Row) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Card 1: Active Meetups */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-[0_2px_8px_rgba(0,0,0,0.02)] border border-[#E2E2DF]/80 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-[#6B7075]">Active Meetups</div>
            <div className="text-2xl sm:text-3xl font-bold text-[#141416] tracking-tight mt-1">
              {data.activeBookings || 12}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#ECECE9]/60 border border-[#E2E2DF] flex items-center justify-center text-[#6B7075]">
            <FileText className="w-5 h-5" />
          </div>
        </div>

        {/* Card 2: In Escrow */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-[0_2px_8px_rgba(0,0,0,0.02)] border border-[#E2E2DF]/80 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-[#6B7075]">In Escrow (INR)</div>
            <div className="text-2xl sm:text-3xl font-bold text-[#141416] tracking-tight mt-1">
              ₹42,850
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#ECECE9]/60 border border-[#E2E2DF] flex items-center justify-center text-[#6B7075]">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Card 3: Total Bookings */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-[0_2px_8px_rgba(0,0,0,0.02)] border border-[#E2E2DF]/80 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-[#6B7075]">Total Bookings</div>
            <div className="text-2xl sm:text-3xl font-bold text-[#141416] tracking-tight mt-1">
              {data.totalBookings || 150}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#ECECE9]/60 border border-[#E2E2DF] flex items-center justify-center text-[#6B7075]">
            <Folder className="w-5 h-5" />
          </div>
        </div>

        {/* Card 4: Pending KYC with Subtle Parrot Highlight */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-[0_2px_8px_rgba(0,0,0,0.02)] border border-[#E2E2DF]/80 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-[#6B7075] flex items-center gap-1.5">
              <span>Pending KYC</span>
              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-[#E2F952] text-[#111111]">
                {data.pendingKycCount || 4} new
              </span>
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-[#141416] tracking-tight mt-1">
              {data.pendingKycCount || 4}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#ECECE9]/60 border border-[#E2E2DF] flex items-center justify-center text-[#6B7075]">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 3. Dual Split Row: Left Chart (58%) + Right Table (42%) (Exact Lunor Split) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Lunor Hatched Area Curve Chart */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-5 shadow-[0_2px_8px_rgba(0,0,0,0.02)] border border-[#E2E2DF]/80 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#141416]">Meetups over time</h2>
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#ECECE9]/60 border border-[#E2E2DF] text-xs font-semibold text-[#141416] cursor-pointer hover:bg-[#ECECE9] transition-colors">
              <Calendar className="w-3.5 h-3.5 text-[#6B7075]" />
              <span>{activeDateRange}</span>
            </div>
          </div>

          {/* SVG Hatched Area Curve Chart */}
          <div className="w-full h-56 relative select-none">
            <svg
              className="w-full h-full overflow-visible"
              viewBox="0 0 500 200"
              preserveAspectRatio="none"
            >
              <defs>
                {/* SVG Diagonal Cross-Hatch Pattern (Lunor style) */}
                <pattern
                  id="lunor-diagonal-hatch"
                  width="10"
                  height="10"
                  patternTransform="rotate(45 0 0)"
                  patternUnits="userSpaceOnUse"
                >
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="10"
                    stroke="#D2D2CF"
                    strokeWidth="1.5"
                  />
                </pattern>
                <linearGradient id="curve-soft-glow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#E2F952" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#ECECE9" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Y-Axis Guidelines & Labels */}
              <g className="text-[10px] fill-[#94999E] font-mono">
                <text x="5" y="20">400</text>
                <line x1="30" y1="16" x2="500" y2="16" stroke="#E2E2DF" strokeDasharray="3 3" />

                <text x="5" y="65">300</text>
                <line x1="30" y1="61" x2="500" y2="61" stroke="#E2E2DF" strokeDasharray="3 3" />

                <text x="5" y="110">200</text>
                <line x1="30" y1="106" x2="500" y2="106" stroke="#E2E2DF" strokeDasharray="3 3" />

                <text x="5" y="155">100</text>
                <line x1="30" y1="151" x2="500" y2="151" stroke="#E2E2DF" strokeDasharray="3 3" />

                <text x="15" y="195">0</text>
                <line x1="30" y1="195" x2="500" y2="195" stroke="#E2E2DF" />
              </g>

              {/* Shaded Area Under Primary Curve with Diagonal Hatching */}
              <path
                d="M 40 130 C 80 120, 110 135, 150 145 C 190 155, 220 90, 250 85 C 290 80, 310 130, 350 125 C 390 120, 420 160, 460 140 L 460 195 L 40 195 Z"
                fill="url(#lunor-diagonal-hatch)"
                opacity="0.9"
              />

              {/* Primary Curve Line (Solid Dark Charcoal) */}
              <path
                d="M 40 130 C 80 120, 110 135, 150 145 C 190 155, 220 90, 250 85 C 290 80, 310 130, 350 125 C 390 120, 420 160, 460 140"
                fill="none"
                stroke="#141416"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Secondary Projection Line (Dashed Lunor Overlay) */}
              <path
                d="M 40 170 C 80 170, 100 130, 140 130 C 180 130, 210 150, 240 120 C 270 90, 290 30, 330 30 C 370 30, 390 80, 420 100 C 450 120, 470 70, 490 60"
                fill="none"
                stroke="#111111"
                strokeWidth="2"
                strokeDasharray="5 5"
                strokeLinecap="round"
              />
            </svg>

            {/* X-Axis Labels */}
            <div className="flex justify-between text-[11px] text-[#94999E] font-medium mt-1 px-8">
              <span>Jan</span>
              <span>Feb</span>
              <span>Mar</span>
              <span>Apr</span>
              <span>May</span>
              <span>Jun</span>
            </div>
          </div>
        </div>

        {/* Right: Lunor Recent Bookings Table */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 shadow-[0_2px_8px_rgba(0,0,0,0.02)] border border-[#E2E2DF]/80 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#E2E2DF]/60">
            <h2 className="text-sm font-bold text-[#141416]">Recent Bookings</h2>
            <div className="relative w-36">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-[#94999E]" />
              <input
                type="text"
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-2 py-1 rounded-xl bg-[#ECECE9]/50 border border-[#E2E2DF]/80 text-xs text-[#141416] placeholder:text-[#94999E] focus:outline-none"
              />
            </div>
          </div>

          {/* Table List */}
          <div className="space-y-2.5 flex-1">
            {recentMeetups.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between text-xs py-1.5 px-2 rounded-xl hover:bg-[#ECECE9]/40 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-full bg-[#111111] text-[#E2F952] font-bold text-[10px] flex items-center justify-center shrink-0">
                    {item.memberAvatar}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-[#141416] truncate">
                      {item.companion}
                    </div>
                    <div className="text-[11px] text-[#6B7075] truncate">
                      {item.member} · {item.amount}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span
                    className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      item.status === "In-Session"
                        ? "bg-sky-50 text-sky-700 font-bold"
                        : item.status === "Confirmed"
                        ? "bg-[#E2F952]/40 text-[#111111] font-semibold"
                        : "bg-[#ECECE9] text-[#6B7075]"
                    }`}
                  >
                    ● {item.status}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <a
            href="/admin/bookings"
            className="w-full text-center py-2 mt-3 rounded-xl bg-[#ECECE9]/60 hover:bg-[#ECECE9] text-xs font-semibold text-[#141416] transition-colors"
          >
            View all bookings ›
          </a>
        </div>
      </div>

      {/* 4. Bottom Metro City Hubs (Exact Lunor "Your Contacts" Style 4 Cards Grid) */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#141416]">Active City Hubs</h2>
          <div className="text-xs text-[#6B7075] font-medium">
            4 active metros · 22 verified companions
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {cityHubs.map((hub) => (
            <div
              key={hub.city}
              className="bg-white rounded-2xl p-4 shadow-[0_2px_8px_rgba(0,0,0,0.02)] border border-[#E2E2DF]/80 flex flex-col justify-between space-y-3"
            >
              <div>
                {/* Top: Folder icon + Avatar Stack */}
                <div className="flex items-center justify-between mb-3">
                  <div className="w-9 h-9 rounded-xl bg-[#ECECE9]/60 border border-[#E2E2DF] flex items-center justify-center text-[#141416]">
                    <Folder className="w-4 h-4 text-[#6B7075]" />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] font-semibold text-[#6B7075]">
                      {hub.hostsCount}+
                    </span>
                    <div className="flex -space-x-1.5 overflow-hidden">
                      {hub.avatars.map((av, idx) => (
                        <div
                          key={idx}
                          className="inline-block h-5 w-5 rounded-full ring-2 ring-white bg-[#111111] text-[9px] font-bold text-white flex items-center justify-center"
                        >
                          {av}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="text-sm font-bold text-[#141416]">{hub.city}</div>
                <div className="text-xs text-[#6B7075] mt-0.5 line-clamp-2 leading-relaxed">
                  {hub.description}
                </div>
              </div>

              {/* Bottom Dual Action Buttons (Lunor Share / Edit style) */}
              <div className="pt-3 border-t border-[#E2E2DF]/60 flex items-center gap-2 text-xs">
                <a
                  href={`/city/${hub.slug}`}
                  target="_blank"
                  className="flex-1 py-1.5 px-2 rounded-xl bg-[#111111] hover:bg-[#222222] text-white font-medium text-center flex items-center justify-center gap-1 transition-colors"
                >
                  <Share2 className="w-3 h-3 text-[#E2F952]" />
                  <span>Directory</span>
                </a>
                <a
                  href="/admin/catalog/cities"
                  className="py-1.5 px-3 rounded-xl bg-[#ECECE9]/60 hover:bg-[#ECECE9] text-[#141416] font-medium text-center flex items-center justify-center gap-1 transition-colors"
                >
                  <Edit2 className="w-3 h-3 text-[#6B7075]" />
                  <span>Edit</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
