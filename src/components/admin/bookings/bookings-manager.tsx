"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, Eye, MessageSquareWarning, Search } from "lucide-react";
import { StatCard } from "@/components/admin/shared/stat-card";
import { StatusBadge } from "@/components/admin/shared/status-badge";
import { BookingDetailDrawer } from "@/components/admin/bookings/booking-detail-drawer";
import type { AdminBookingRow } from "@/lib/admin/bookings-queries";

function formatInr(val: number): string {
  return `₹${Math.round(val).toLocaleString("en-IN")}`;
}

export function BookingsManager({ bookings: initialBookings }: { bookings: AdminBookingRow[] }) {
  const router = useRouter();
  const [bookings, setBookings] = useState<AdminBookingRow[]>(initialBookings);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [escrowFilter, setEscrowFilter] = useState("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    setBookings(initialBookings);
  }, [initialBookings]);

  const selectedBooking = useMemo(
    () => bookings.find((b) => b.id === selectedId) || null,
    [bookings, selectedId]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== "ALL" && b.status !== statusFilter) return false;
      if (escrowFilter !== "ALL" && b.escrowStatus !== escrowFilter) return false;
      if (!q) return true;
      return (
        b.bookingNumber.toLowerCase().includes(q) ||
        b.memberName.toLowerCase().includes(q) ||
        b.hostName.toLowerCase().includes(q) ||
        b.cityName.toLowerCase().includes(q) ||
        b.venueName.toLowerCase().includes(q)
      );
    });
  }, [bookings, search, statusFilter, escrowFilter]);

  const escrowHeldTotal = bookings
    .filter((b) => b.escrowStatus === "HELD_IN_ESCROW")
    .reduce((acc, b) => acc + b.totalAmount, 0);
  const releasedHostTotal = bookings
    .filter((b) => b.escrowStatus === "RELEASED_TO_HOST")
    .reduce((acc, b) => acc + b.companionFee, 0);
  const redactedChatsTotal = bookings.reduce((acc, b) => acc + b.redactedChatCount, 0);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="rounded-xl sm:rounded-2xl border-2 border-[#141414] bg-white p-3.5 sm:p-5 shadow-[2.5px_2.5px_0_#141414]">
        <h1 className="font-display text-lg sm:text-2xl font-black text-[#141414]">
          Bookings
        </h1>
        <p className="mt-0.5 text-xs sm:text-sm font-medium text-[#5C5954]">
          View bookings, check flagged chats, mark sessions done, or refund payments.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="All Bookings" value={bookings.length} surface="white" />
        <StatCard
          label="Money on Hold"
          value={formatInr(escrowHeldTotal)}
          surface="sunny"
          badgeText="HOLD"
          badgeTone="amber"
        />
        <StatCard
          label="Paid to Hosts"
          value={formatInr(releasedHostTotal)}
          surface="lime"
          badgeText="PAID"
          badgeTone="green"
        />
        <StatCard
          label="Flagged Chats"
          value={redactedChatsTotal}
          badgeText={redactedChatsTotal > 0 ? "CHECK" : "CLEAN"}
          badgeTone={redactedChatsTotal > 0 ? "rose" : "green"}
        />
      </div>

      <div className="rounded-2xl border-2 border-[#141414] bg-white shadow-[3px_3px_0_#141414]">
        <div className="flex flex-col gap-3 border-b-2 border-[#141414] p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C5954]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search booking #, member, host, venue..."
              className="w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] py-2 pl-9 pr-3 text-xs font-semibold text-[#141414] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-1.5 text-xs font-bold text-[#141414] focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING_ACCEPTANCE">Pending Acceptance</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>

            <select
              value={escrowFilter}
              onChange={(e) => setEscrowFilter(e.target.value)}
              className="rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-1.5 text-xs font-bold text-[#141414] focus:outline-none"
            >
              <option value="ALL">All Escrow</option>
              <option value="HELD_IN_ESCROW">Held in Escrow</option>
              <option value="RELEASED_TO_HOST">Released to Host</option>
              <option value="REFUNDED_TO_MEMBER">Refunded</option>
              <option value="DISPUTED">Disputed</option>
            </select>
          </div>
        </div>

        {/* Mobile Cards (< md) */}
        <div className="divide-y divide-[#141414]/15 md:hidden">
          {filtered.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs font-bold text-[#5C5954]">
              No bookings match your current filter.
            </div>
          ) : (
            filtered.map((b) => (
              <div key={b.id} className="p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-xs font-black text-[#141414]">
                      {b.bookingNumber}
                    </div>
                    <div className="text-xs font-bold text-[#141414] mt-0.5">
                      {b.memberName} <span className="font-normal text-[#5C5954]">· Host: {b.hostName}</span>
                    </div>
                    <div className="text-[11px] text-[#5C5954]">
                      {b.venueName} ({b.durationHours}h) · {b.cityName}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-sm font-black tabular-nums">
                      {formatInr(b.totalAmount)}
                    </div>
                    <div className="text-[10px] font-mono font-bold text-[#166534]">
                      To Host (70%): {formatInr(b.companionFee)}
                    </div>
                    <div className="text-[10px] font-mono text-[#5C5954]">
                      App (30%): {formatInr(b.platformShare30)}
                    </div>
                    <div className="text-[10px] font-mono text-[#5C5954] truncate max-w-[140px]">
                      {b.hostUpiId || "No UPI"}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1">
                    <StatusBadge status={b.status} />
                    <StatusBadge status={b.escrowStatus} />
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedId(b.id)}
                    className="inline-flex items-center gap-1 rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-2.5 py-1 text-[11px] font-extrabold text-[#141414] hover:bg-[#C6F432]"
                  >
                    <Eye className="h-3 w-3" />
                    Inspect
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table (md+) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b-2 border-[#141414] bg-[#FFF8EE] text-[11px] font-black uppercase tracking-wider text-[#5C5954]">
                <th className="px-4 py-3">Booking #</th>
                <th className="px-4 py-3">Member & Host</th>
                <th className="px-4 py-3">Schedule & Venue</th>
                <th className="px-4 py-3 text-right">Amount / Share</th>
                <th className="px-4 py-3">Status & Escrow</th>
                <th className="px-4 py-3 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141414]/15">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <CalendarClock className="h-7 w-7 text-[#5C5954]" />
                      <span className="text-xs font-bold text-[#5C5954]">
                        No bookings match your current filter.
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-[#FFF8EE]/70">
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs font-black text-[#141414]">
                        {b.bookingNumber}
                      </div>
                      <div className="text-[11px] text-[#5C5954]">{b.cityName}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#141414]">{b.memberName}</div>
                      <div className="text-xs text-[#5C5954]">Host: {b.hostName}</div>
                      <div className="font-mono text-[11px] font-bold text-[#166534]">
                        UPI: {b.hostUpiId || "Not set"}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#141414]">
                        {b.venueName} ({b.durationHours}h)
                      </div>
                      <div className="text-xs text-[#5C5954]">
                        {new Date(b.scheduledDate).toLocaleString("en-IN", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      <div className="font-black text-[#141414]">Paid: {formatInr(b.totalAmount)}</div>
                      <div className="text-[11px] font-bold text-[#166534]">
                        Host 70%: {formatInr(b.companionFee)}
                      </div>
                      <div className="text-[11px] text-[#5C5954]">
                        App 30%: {formatInr(b.platformShare30)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge status={b.status} />
                        <StatusBadge status={b.escrowStatus} />
                        {b.redactedChatCount > 0 && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-black text-[#9F1239]">
                            <MessageSquareWarning className="h-3 w-3" />
                            {b.redactedChatCount} redacted
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedId(b.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-1.5 text-xs font-extrabold text-[#141414] hover:bg-[#C6F432]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <BookingDetailDrawer
        booking={selectedBooking}
        onClose={() => setSelectedId(null)}
        onActionDone={(updatedFields) => {
          setBookings((prev) =>
            prev.map((b) => (b.id === updatedFields.id ? { ...b, ...updatedFields } : b))
          );
          router.refresh();
        }}
      />
    </div>
  );
}
