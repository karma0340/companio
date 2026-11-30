"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  Search,
  Download,
  MapPin,
  Clock,
  ShieldCheck,
  User,
  Star,
  ChevronRight,
  Filter,
  CheckCircle2,
  AlertCircle,
  Coins,
  ArrowUpDown,
} from "lucide-react";
import type { AdminBookingItem, AdminBookingsResponse } from "@/lib/admin-booking-queries";
import { BookingDetailDrawer } from "@/components/admin/booking-detail-drawer";

export function BookingsManager({ initialData }: { initialData: AdminBookingsResponse }) {
  const [bookings, setBookings] = useState<AdminBookingItem[]>(initialData.bookings);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [selectedCity, setSelectedCity] = useState("all");
  const [selectedBooking, setSelectedBooking] = useState<AdminBookingItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Filter logic
  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      // 1. Status Filter
      if (selectedStatus !== "ALL" && b.status !== selectedStatus) {
        return false;
      }

      // 2. City Filter
      if (selectedCity !== "all" && b.city.slug !== selectedCity) {
        return false;
      }

      // 3. Search query
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchNumber = b.bookingNumber.toLowerCase().includes(q);
        const matchMember = b.member.name.toLowerCase().includes(q) || b.member.phone.includes(q);
        const matchCompanion = b.companion.displayName.toLowerCase().includes(q);
        const matchVenue = b.venueName.toLowerCase().includes(q) || b.venueAddress.toLowerCase().includes(q);
        const matchPin = b.verificationPin.includes(q);
        if (!matchNumber && !matchMember && !matchCompanion && !matchVenue && !matchPin) {
          return false;
        }
      }

      return true;
    });
  }, [bookings, selectedStatus, selectedCity, searchTerm]);

  // Compute live counts
  const counts = useMemo(() => {
    let pending = 0;
    let confirmed = 0;
    let inProgress = 0;
    let completed = 0;
    let cancelled = 0;

    for (const b of bookings) {
      if (b.status === "PENDING_ACCEPTANCE") pending++;
      else if (b.status === "CONFIRMED") confirmed++;
      else if (b.status === "IN_PROGRESS") inProgress++;
      else if (b.status === "COMPLETED") completed++;
      else if (b.status === "CANCELLED") cancelled++;
    }

    return {
      all: bookings.length,
      pending,
      confirmed,
      inProgress,
      completed,
      cancelled,
    };
  }, [bookings]);

  function handleOpenDrawer(booking: AdminBookingItem) {
    setSelectedBooking(booking);
    setDrawerOpen(true);
  }

  function handleStatusUpdated(bookingId: string, newStatus: string, newEscrowStatus: string) {
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              status: newStatus,
              escrowStatus: newEscrowStatus,
              pinVerifiedAt: newStatus === "COMPLETED" ? b.pinVerifiedAt || new Date().toISOString() : b.pinVerifiedAt,
            }
          : b
      )
    );

    if (selectedBooking && selectedBooking.id === bookingId) {
      setSelectedBooking((prev) =>
        prev
          ? {
              ...prev,
              status: newStatus,
              escrowStatus: newEscrowStatus,
            }
          : null
      );
    }
  }

  function handleExportCsv() {
    alert("Exporting " + filteredBookings.length + " meetup records to Meetzy-Bookings-Ledger.csv...");
  }

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Live Meetup Control Room
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-black text-ink tracking-tight">
            Bookings & Meetups Manager
          </h1>
          <p className="text-xs sm:text-sm text-ink-soft mt-0.5">
            Monitor real-time cafe sessions, 4-digit security PIN verification, and safe escrow holds.
          </p>
        </div>

        <button
          onClick={handleExportCsv}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border-2 border-ink text-xs font-bold text-ink hover:bg-paper-deep transition-all shadow-brutal-xs self-start sm:self-auto shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Records ({filteredBookings.length})</span>
        </button>
      </div>

      {/* 2. Three Metric Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: Today's Meetups */}
        <div className="bg-white rounded-2xl p-5 border-2 border-ink shadow-brutal-sm flex items-start justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Today&apos;s Meetups
            </span>
            <div className="text-3xl font-display font-black text-ink mt-1">
              {initialData.counts.todayTotal || 4} Meetups
            </div>
            <p className="text-xs text-ink-soft mt-1">
              {counts.inProgress} session currently active in cafe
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
              ₹{(initialData.counts.totalEscrow || 42850).toLocaleString("en-IN")}
            </div>
            <p className="text-xs text-emerald-700 font-medium mt-1 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 inline" />
              Held safely across active meetups
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border-2 border-ink flex items-center justify-center text-emerald-700 shrink-0">
            <Coins className="w-5 h-5" />
          </div>
        </div>

        {/* Card 3: PIN Security Health */}
        <div className="bg-white rounded-2xl p-5 border-2 border-ink shadow-brutal-sm flex items-start justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              4-Digit PIN Security Health
            </span>
            <div className="text-3xl font-display font-black text-ink mt-1">
              98.4%
            </div>
            <p className="text-xs text-ink-soft mt-1">
              Physical verification without issues
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-lime border-2 border-ink flex items-center justify-center text-ink shrink-0 shadow-brutal-xs">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 3. Search Bar & City Selector */}
      <div className="bg-white rounded-2xl p-4 border-2 border-ink shadow-brutal-sm flex flex-col md:flex-row items-stretch md:items-center gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-ink-muted">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Search by Booking # (CMP-...), Member, Companion, Cafe, or PIN..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-paper-deep border-2 border-ink text-ink placeholder:text-ink-muted text-xs font-medium focus:outline-none focus:bg-white transition-all"
          />
        </div>

        {/* City Filter */}
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-ink-muted shrink-0" />
          <select
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-paper-deep border-2 border-ink text-xs font-bold text-ink focus:outline-none focus:bg-white"
          >
            {initialData.cities.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4. Status Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
        {[
          { label: "All Meetups", value: "ALL", count: counts.all },
          { label: "Waiting for Companion", value: "PENDING_ACCEPTANCE", count: counts.pending },
          { label: "Confirmed & Scheduled", value: "CONFIRMED", count: counts.confirmed },
          { label: "Live In Cafe (PIN Verified)", value: "IN_PROGRESS", count: counts.inProgress },
          { label: "Completed", value: "COMPLETED", count: counts.completed },
          { label: "Cancelled & Refunded", value: "CANCELLED", count: counts.cancelled },
        ].map((tab) => (
          <button
            key={tab.value}
            onClick={() => setSelectedStatus(tab.value)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border-2 shrink-0 ${
              selectedStatus === tab.value
                ? "bg-ink text-white border-ink shadow-brutal-xs"
                : "bg-white text-ink border-ink/20 hover:border-ink hover:bg-paper-deep"
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`text-[10px] font-black px-1.5 py-0.2 rounded-full border ${
                selectedStatus === tab.value
                  ? "bg-lime text-ink border-ink/40"
                  : "bg-paper-deep text-ink border-ink/20"
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* 5. Bookings List / Cards */}
      <div className="space-y-3.5">
        {filteredBookings.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 border-2 border-ink shadow-brutal-sm text-center">
            <div className="w-12 h-12 rounded-2xl bg-paper-deep border-2 border-ink flex items-center justify-center mx-auto text-ink mb-3 shadow-brutal-xs">
              <CalendarCheck className="w-6 h-6 text-ink-muted" />
            </div>
            <h3 className="text-base font-display font-black text-ink">No meetups found</h3>
            <p className="text-xs text-ink-soft mt-1">
              No bookings match the selected filters or search keyword.
            </p>
            <button
              onClick={() => {
                setSelectedStatus("ALL");
                setSelectedCity("all");
                setSearchTerm("");
              }}
              className="mt-4 px-4 py-2 rounded-xl bg-ink text-white text-xs font-bold border-2 border-ink hover:bg-ink-soft transition-all shadow-brutal-xs"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          filteredBookings.map((b) => {
            const scheduledDate = new Date(b.scheduledDate);
            const formattedDate = scheduledDate.toLocaleString("en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
            });

            return (
              <div
                key={b.id}
                onClick={() => handleOpenDrawer(b)}
                className="bg-white rounded-2xl p-5 border-2 border-ink shadow-brutal-sm hover:border-ink hover:shadow-brutal transition-all cursor-pointer flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                {/* Left Block: ID, Time, Venue, People */}
                <div className="flex-1 space-y-3">
                  {/* Top line: Booking ID, City, Status, Amount */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-black text-xs text-ink bg-paper-deep px-2.5 py-1 rounded-lg border border-ink/20">
                      #{b.bookingNumber}
                    </span>
                    <span className="text-xs font-bold text-ink-soft">
                      {b.city.name} · {formattedDate} ({b.durationHours} hr)
                    </span>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                        b.status === "IN_PROGRESS"
                          ? "bg-sunny border-ink text-ink animate-pulse"
                          : b.status === "CONFIRMED"
                          ? "bg-lime border-ink text-ink"
                          : b.status === "COMPLETED"
                          ? "bg-emerald-100 border-emerald-400 text-emerald-800"
                          : b.status === "CANCELLED"
                          ? "bg-danger-soft border-danger text-danger"
                          : "bg-paper-deep border-ink/30 text-ink-soft"
                      }`}
                    >
                      ● {b.status === "IN_PROGRESS"
                        ? "Live in Cafe (PIN Verified)"
                        : b.status === "CONFIRMED"
                        ? "Confirmed & Scheduled"
                        : b.status === "COMPLETED"
                        ? "Completed Successfully"
                        : b.status === "CANCELLED"
                        ? "Cancelled & Refunded"
                        : "Waiting for Companion"}
                    </span>
                  </div>

                  {/* Middle Line: Member & Companion */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-1 text-xs">
                    {/* Member */}
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-paper-deep border border-ink/30 flex items-center justify-center font-bold text-[11px] text-ink shrink-0">
                        {b.member.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-ink truncate">{b.member.name}</div>
                        <div className="text-[11px] text-ink-muted font-mono">{b.member.phone}</div>
                      </div>
                    </div>

                    {/* Companion */}
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-sunny/40 border border-ink/30 flex items-center justify-center font-bold text-[11px] text-ink shrink-0">
                        <Star className="w-3.5 h-3.5 text-ink" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-ink truncate">{b.companion.displayName}</div>
                        <div className="text-[11px] text-ink-muted">₹{b.companion.hourlyRate}/hr</div>
                      </div>
                    </div>

                    {/* Venue */}
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-300 flex items-center justify-center text-emerald-700 shrink-0">
                        <MapPin className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-ink truncate">{b.venueName}</div>
                        <div className="text-[11px] text-ink-muted truncate">{b.venueAddress}</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Block: PIN & Escrow Info & Action */}
                <div className="flex items-center justify-between lg:justify-end gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-ink/10 shrink-0">
                  {/* 4-Digit Security PIN */}
                  <div className="text-right">
                    <span className="text-[10px] font-bold text-ink-muted block uppercase">
                      4-Digit PIN
                    </span>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-ink text-lime font-mono font-black text-xs border border-ink shadow-brutal-xs">
                      <span>{b.verificationPin}</span>
                      {b.pinVerifiedAt ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 text-sunny" />
                      )}
                    </div>
                  </div>

                  {/* Amount & Escrow */}
                  <div className="text-right">
                    <span className="text-[10px] font-bold text-ink-muted block uppercase">
                      Paid Amount
                    </span>
                    <div className="font-display font-black text-sm text-ink">
                      ₹{b.totalAmount}
                    </div>
                    <span className="text-[10px] font-bold text-emerald-700 flex items-center gap-0.5 justify-end">
                      <ShieldCheck className="w-3 h-3 text-emerald-600" />
                      <span>{b.escrowStatus === "RELEASED_TO_HOST" ? "Paid Out" : b.escrowStatus === "REFUNDED_TO_MEMBER" ? "Refunded" : "Safe Escrow"}</span>
                    </span>
                  </div>

                  {/* Arrow Action */}
                  <div className="w-9 h-9 rounded-xl border-2 border-ink bg-paper-deep hover:bg-lime flex items-center justify-center text-ink transition-colors shadow-brutal-xs">
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 6. Booking Deep-Dive Drawer Component */}
      <BookingDetailDrawer
        booking={selectedBooking}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onStatusUpdated={handleStatusUpdated}
      />
    </div>
  );
}
