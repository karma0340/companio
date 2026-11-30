"use client";

import { useState } from "react";
import {
  X,
  MapPin,
  Clock,
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
  CheckCircle2,
  RefreshCw,
  Coins,
  KeyRound,
  User,
  Star,
  Check,
  AlertCircle,
} from "lucide-react";
import type { AdminBookingItem } from "@/lib/admin-booking-queries";

interface BookingDetailDrawerProps {
  booking: AdminBookingItem | null;
  isOpen: boolean;
  onClose: () => void;
  onStatusUpdated?: (bookingId: string, newStatus: string, newEscrowStatus: string) => void;
}

export function BookingDetailDrawer({
  booking,
  isOpen,
  onClose,
  onStatusUpdated,
}: BookingDetailDrawerProps) {
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  if (!isOpen || !booking) return null;

  async function handleRefund() {
    if (!booking) return;
    const confirmed = window.confirm(
      `Are you sure you want to cancel booking #${booking.bookingNumber} and initiate a full refund of ₹${booking.totalAmount} to the member?`
    );
    if (!confirmed) return;

    setLoadingAction("refund");
    setActionError(null);
    setActionSuccess(null);

    try {
      const res = await fetch("/api/admin/bookings/refund", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: booking.id,
          reason: "Operator initiated cancellation and full refund",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setActionError(data.error || "Failed to process refund.");
        setLoadingAction(null);
        return;
      }

      setActionSuccess(data.message || "Refund successfully initiated.");
      onStatusUpdated?.(booking.id, "CANCELLED", "REFUNDED_TO_MEMBER");
    } catch {
      setActionError("Network error. Please try again.");
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleOverrideComplete() {
    if (!booking) return;
    const confirmed = window.confirm(
      `Are you sure you want to manually mark booking #${booking.bookingNumber} as Completed? This will start the 2-day cooling window for companion payout.`
    );
    if (!confirmed) return;

    setLoadingAction("complete");
    setActionError(null);
    setActionSuccess(null);

    try {
      const res = await fetch("/api/admin/bookings/override-complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: booking.id,
          reason: "Manual meetup completion override by operator",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setActionError(data.error || "Failed to complete booking.");
        setLoadingAction(null);
        return;
      }

      setActionSuccess(data.message || "Booking marked as Completed.");
      onStatusUpdated?.(booking.id, "COMPLETED", booking.escrowStatus);
    } catch {
      setActionError("Network error. Please try again.");
    } finally {
      setLoadingAction(null);
    }
  }

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${booking.venueName}, ${booking.venueAddress}`
  )}`;

  const scheduledDate = new Date(booking.scheduledDate);
  const formattedScheduled = scheduledDate.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const createdDate = new Date(booking.createdAt).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-ink/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <div className="relative z-50 w-full max-w-xl bg-white h-full border-l-2 border-ink shadow-brutal flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="p-5 border-b-2 border-ink/10 flex items-center justify-between bg-paper/60">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-ink-muted uppercase tracking-wider">
                Meetup Dossier
              </span>
              <span
                className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                  booking.status === "IN_PROGRESS"
                    ? "bg-sunny border-ink text-ink animate-pulse"
                    : booking.status === "CONFIRMED"
                    ? "bg-lime border-ink text-ink"
                    : booking.status === "COMPLETED"
                    ? "bg-emerald-100 border-emerald-400 text-emerald-800"
                    : booking.status === "CANCELLED"
                    ? "bg-danger-soft border-danger text-danger"
                    : "bg-paper-deep border-ink/30 text-ink-soft"
                }`}
              >
                ● {booking.status === "IN_PROGRESS"
                  ? "Live in Cafe (PIN Verified)"
                  : booking.status === "CONFIRMED"
                  ? "Confirmed & Scheduled"
                  : booking.status === "COMPLETED"
                  ? "Completed Successfully"
                  : booking.status === "CANCELLED"
                  ? "Cancelled & Refunded"
                  : "Waiting for Host"}
              </span>
            </div>
            <h2 className="text-xl font-display font-black text-ink mt-0.5">
              #{booking.bookingNumber}
            </h2>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl border-2 border-ink bg-white text-ink hover:bg-paper-deep transition-colors shadow-brutal-xs"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {actionError && (
            <div className="p-3.5 rounded-xl bg-danger-soft border-2 border-danger text-danger text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{actionError}</span>
            </div>
          )}

          {actionSuccess && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border-2 border-emerald-600 text-emerald-800 text-xs font-bold flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{actionSuccess}</span>
            </div>
          )}

          {/* 1. 4-Digit Security PIN Card */}
          <div className="bg-paper-deep rounded-2xl p-4 border-2 border-ink shadow-brutal-xs flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted block">
                4-Digit Meetup Security PIN
              </span>
              <p className="text-xs text-ink-soft mt-0.5">
                {booking.pinVerifiedAt
                  ? `Verified at cafe: ${new Date(booking.pinVerifiedAt).toLocaleTimeString("en-IN")}`
                  : "Member shares with companion at cafe to start session"}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="px-3.5 py-1.5 rounded-xl bg-ink text-lime font-mono font-black text-lg tracking-widest border-2 border-ink shadow-brutal-xs">
                {booking.verificationPin}
              </div>
              {booking.pinVerifiedAt ? (
                <div className="w-8 h-8 rounded-xl bg-emerald-100 border border-emerald-400 flex items-center justify-center text-emerald-700" title="PIN Verified">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              ) : (
                <div className="w-8 h-8 rounded-xl bg-sunny border border-ink flex items-center justify-center text-ink" title="Pending Verification">
                  <Clock className="w-4 h-4" />
                </div>
              )}
            </div>
          </div>

          {/* 2. Timeline */}
          <div className="bg-white rounded-2xl p-4 border-2 border-ink shadow-brutal-xs">
            <h3 className="text-sm font-display font-black text-ink mb-3 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-ink-muted" />
              <span>Meetup Progress Timeline</span>
            </h3>

            <div className="space-y-3 relative before:absolute before:inset-y-2 before:left-3.5 before:w-0.5 before:bg-ink/15 text-xs">
              {/* Step 1: Booking Created */}
              <div className="flex items-start gap-3 relative">
                <div className="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 border border-ink text-xs font-bold z-10">
                  ✓
                </div>
                <div>
                  <div className="font-bold text-ink">Booking Created & Paid via UPI</div>
                  <div className="text-ink-muted text-[11px]">{createdDate} · ₹{booking.totalAmount} secured</div>
                </div>
              </div>

              {/* Step 2: Host Accepted */}
              <div className="flex items-start gap-3 relative">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 border border-ink text-xs font-bold z-10 ${
                    booking.status !== "PENDING_ACCEPTANCE"
                      ? "bg-emerald-500 text-white"
                      : "bg-sunny text-ink animate-pulse"
                  }`}
                >
                  {booking.status !== "PENDING_ACCEPTANCE" ? "✓" : "2"}
                </div>
                <div>
                  <div className="font-bold text-ink">
                    {booking.status !== "PENDING_ACCEPTANCE"
                      ? "Companion Confirmed Meeting"
                      : "Waiting for Companion Confirmation"}
                  </div>
                  <div className="text-ink-muted text-[11px]">
                    {booking.status === "PENDING_ACCEPTANCE"
                      ? "Must respond within 12-hour acceptance window"
                      : "Confirmed meeting at public venue"}
                  </div>
                </div>
              </div>

              {/* Step 3: Cafe PIN Handshake */}
              <div className="flex items-start gap-3 relative">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 border border-ink text-xs font-bold z-10 ${
                    booking.pinVerifiedAt
                      ? "bg-emerald-500 text-white"
                      : booking.status === "CONFIRMED"
                      ? "bg-paper-deep text-ink"
                      : "bg-paper-deep text-ink-muted"
                  }`}
                >
                  {booking.pinVerifiedAt ? "✓" : "3"}
                </div>
                <div>
                  <div className="font-bold text-ink">
                    {booking.pinVerifiedAt
                      ? `Physical Meet Started (PIN ${booking.verificationPin} Verified)`
                      : "Scheduled Physical Meet at Cafe"}
                  </div>
                  <div className="text-ink-muted text-[11px]">
                    Meeting scheduled for: {formattedScheduled} ({booking.durationHours} hr)
                  </div>
                </div>
              </div>

              {/* Step 4: Escrow & Payout Hold */}
              <div className="flex items-start gap-3 relative">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 border border-ink text-xs font-bold z-10 ${
                    booking.status === "COMPLETED" && booking.escrowStatus === "RELEASED_TO_HOST"
                      ? "bg-emerald-500 text-white"
                      : booking.status === "COMPLETED"
                      ? "bg-sunny text-ink"
                      : "bg-paper-deep text-ink-muted"
                  }`}
                >
                  {booking.status === "COMPLETED" && booking.escrowStatus === "RELEASED_TO_HOST" ? "✓" : "4"}
                </div>
                <div>
                  <div className="font-bold text-ink">
                    {booking.escrowStatus === "RELEASED_TO_HOST"
                      ? "Host 70% Share Released to UPI"
                      : "2-Day Safety Cooling Period"}
                  </div>
                  <div className="text-ink-muted text-[11px]">
                    {booking.escrowStatus === "RELEASED_TO_HOST"
                      ? "Paid out to companion bank account"
                      : "Funds safe in escrow until cooling period clears"}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Venue & Public Cafe Details */}
          <div className="bg-white rounded-2xl p-4 border-2 border-ink shadow-brutal-xs">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-display font-black text-ink flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-ink-muted" />
                <span>Verified Public Cafe Venue</span>
              </h3>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[11px] font-bold text-ink underline flex items-center gap-1 hover:text-ink-soft"
              >
                <span>Google Maps</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="p-3 rounded-xl bg-paper/60 border border-ink/15">
              <div className="text-sm font-bold text-ink">{booking.venueName}</div>
              <div className="text-xs text-ink-soft mt-0.5">{booking.venueAddress}</div>
              <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Approved Safe Public Venue ({booking.city.name})</span>
              </div>
            </div>
          </div>

          {/* 4. Two Parties: Member & Companion */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Member Card */}
            <div className="p-3.5 rounded-xl border-2 border-ink bg-white shadow-brutal-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted flex items-center gap-1">
                <User className="w-3 h-3" />
                <span>Member Details</span>
              </span>
              <div className="text-sm font-bold text-ink mt-1">{booking.member.name}</div>
              <div className="text-xs text-ink-soft font-mono mt-0.5">{booking.member.phone}</div>
              <div className="text-[11px] text-ink-muted truncate mt-0.5">{booking.member.email}</div>
            </div>

            {/* Companion Card */}
            <div className="p-3.5 rounded-xl border-2 border-ink bg-white shadow-brutal-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted flex items-center gap-1">
                <Star className="w-3 h-3 text-amber-500" />
                <span>Companion Details</span>
              </span>
              <div className="text-sm font-bold text-ink mt-1">{booking.companion.displayName}</div>
              <div className="text-xs text-ink-soft font-mono mt-0.5">{booking.companion.phone}</div>
              <div className="text-[11px] text-ink-muted mt-0.5">
                Rate: ₹{booking.companion.hourlyRate}/hr · {booking.companion.cityName}
              </div>
            </div>
          </div>

          {/* 5. Financial Breakdown Card */}
          <div className="bg-white rounded-2xl p-4 border-2 border-ink shadow-brutal-xs">
            <h3 className="text-sm font-display font-black text-ink mb-2 flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-ink-muted" />
              <span>Payment & Escrow Distribution</span>
            </h3>

            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-ink-soft">
                <span>Companion Share (70%)</span>
                <span className="font-bold text-ink font-mono">₹{booking.companionFee}</span>
              </div>
              <div className="flex items-center justify-between text-ink-soft">
                <span>Meetzy Platform Fee</span>
                <span className="font-bold text-ink font-mono">₹{booking.platformFee}</span>
              </div>
              <div className="flex items-center justify-between text-ink-soft">
                <span>GST (18%)</span>
                <span className="font-bold text-ink font-mono">₹{booking.gstAmount}</span>
              </div>
              <div className="pt-2 border-t border-ink/15 flex items-center justify-between text-sm font-bold text-ink">
                <span>Total Collected</span>
                <span className="font-display font-black text-base">₹{booking.totalAmount}</span>
              </div>
            </div>
          </div>

          {/* 6. Safety & SOS Checks */}
          <div className="p-3.5 rounded-xl bg-paper-deep border border-ink/20 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <div>
                <div className="text-xs font-bold text-ink">Security & Safety Status</div>
                <div className="text-[11px] text-ink-muted">
                  {booking.hasActiveSos ? "⚠️ Active SOS Alert Reported" : "All Clear · 0 Alerts Raised"}
                </div>
              </div>
            </div>

            <span
              className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                booking.hasActiveSos
                  ? "bg-danger text-white border-danger"
                  : "bg-emerald-100 text-emerald-800 border-emerald-300"
              }`}
            >
              {booking.hasActiveSos ? "SOS Active" : "Verified Safe"}
            </span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t-2 border-ink/10 bg-paper/60 flex items-center justify-between gap-3">
          {booking.status !== "CANCELLED" && (
            <button
              onClick={handleRefund}
              disabled={loadingAction === "refund"}
              className="px-4 py-2.5 rounded-xl bg-white border-2 border-danger text-danger text-xs font-bold hover:bg-danger-soft transition-colors shadow-brutal-xs disabled:opacity-50 flex items-center gap-1.5"
            >
              {loadingAction === "refund" ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5" />
              )}
              <span>Cancel & Refund (₹{booking.totalAmount})</span>
            </button>
          )}

          {booking.status !== "COMPLETED" && booking.status !== "CANCELLED" && (
            <button
              onClick={handleOverrideComplete}
              disabled={loadingAction === "complete"}
              className="px-4 py-2.5 rounded-xl bg-ink text-white text-xs font-bold hover:bg-ink-soft transition-colors border-2 border-ink shadow-brutal-xs disabled:opacity-50 flex items-center gap-1.5 ml-auto"
            >
              {loadingAction === "complete" ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5 text-lime" />
              )}
              <span>Mark Completed Override</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
