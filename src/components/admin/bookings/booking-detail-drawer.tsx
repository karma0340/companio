"use client";

import React, { useState } from "react";
import {
  AlertOctagon,
  CheckCircle2,
  Loader2,
  MapPin,
  MessageSquareWarning,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { DetailDrawer } from "@/components/admin/shared/detail-drawer";
import { StatusBadge } from "@/components/admin/shared/status-badge";
import type { AdminBookingRow } from "@/lib/admin/bookings-queries";

interface BookingDetailDrawerProps {
  booking: AdminBookingRow | null;
  onClose: () => void;
  onActionDone: (updatedFields: Partial<AdminBookingRow> & { id: string }) => void;
}

export function BookingDetailDrawer({
  booking,
  onClose,
  onActionDone,
}: BookingDetailDrawerProps) {
  const [reason, setReason] = useState("");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  if (!booking) return null;

  async function runAction(
    action: "force_complete" | "cancel_refund" | "mark_disputed",
    refundPercent?: number
  ) {
    if (!booking) return;
    setBusyAction(action + (refundPercent ?? ""));
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/bookings/${booking.id}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          refundPercent,
          reason: reason.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedback({ type: "err", msg: json.error || "Action failed." });
        return;
      }
      setFeedback({ type: "ok", msg: json.message || "Override applied." });
      setReason("");
      const nextPatch: Partial<AdminBookingRow> & { id: string } = { id: booking.id };
      if (action === "force_complete") {
        nextPatch.status = "COMPLETED";
        nextPatch.escrowStatus = "RELEASED_TO_HOST";
      } else if (action === "cancel_refund") {
        nextPatch.status = "CANCELLED";
        nextPatch.escrowStatus = "REFUNDED_TO_MEMBER";
      } else if (action === "mark_disputed") {
        nextPatch.escrowStatus = "DISPUTED";
      }
      onActionDone(nextPatch);
    } catch {
      setFeedback({ type: "err", msg: "Network error while applying booking override." });
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <DetailDrawer
      open={Boolean(booking)}
      onClose={onClose}
      title={`Booking ${booking.bookingNumber}`}
      subtitle={`${booking.activityTitle} in ${booking.cityName} | ${booking.durationHours}h`}
    >
      <div className="space-y-5">
        {/* Status & Escrow Card */}
        <div className="rounded-2xl border-2 border-[#141414] bg-white p-4 shadow-[2px_2px_0_#141414]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <StatusBadge status={booking.status} />
              <StatusBadge status={booking.escrowStatus} />
            </div>
            <span className="font-mono text-xs font-bold text-[#5C5954]">
              PIN: <strong className="text-[#141414]">{booking.verificationPin}</strong> ({booking.pinVerifiedAt ? "Verified" : "Pending"})
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div className="rounded-xl border border-[#141414] bg-[#FFF8EE] p-2.5">
              <div className="font-bold text-[#5C5954]">Member Paid (100%)</div>
              <div className="mt-0.5 font-mono text-sm font-black tabular-nums">
                ₹{booking.totalAmount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
              </div>
            </div>
            <div className="rounded-xl border border-[#141414] bg-[#C6F432]/40 p-2.5">
              <div className="font-bold text-[#5C5954]">Give to Host (70%)</div>
              <div className="mt-0.5 font-mono text-sm font-black tabular-nums text-[#166534]">
                ₹{booking.companionFee.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
              </div>
              <div className="mt-0.5 font-mono text-[10px] truncate text-[#141414]">
                {booking.hostUpiId || "No UPI set"}
              </div>
            </div>
            <div className="rounded-xl border border-[#141414] bg-[#FFF8EE] p-2.5">
              <div className="font-bold text-[#5C5954]">We Keep (30%)</div>
              <div className="mt-0.5 font-mono text-sm font-black tabular-nums">
                ₹{booking.platformShare30.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-[#5C5954]">
                Net: ₹{Math.round(booking.platformFee)} + GST ₹{Math.round(booking.gstAmount)}
              </div>
            </div>
            <div className="rounded-xl border border-[#141414] bg-[#FFF8EE] p-2.5">
              <div className="font-bold text-[#5C5954]">Payout Stage</div>
              <div className="mt-0.5 font-mono text-xs font-black text-[#141414]">
                {booking.payoutStage.replace(/_/g, " ")}
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-[#5C5954]">
                Rzp Est: ~₹{Math.round(booking.estimatedGatewayFee)}
              </div>
            </div>
          </div>

          <div className="mt-3 space-y-1 text-xs text-[#5C5954]">
            <div>
              <strong className="text-[#141414]">Member:</strong> {booking.memberName}{" "}
              {booking.memberPhone ? `(${booking.memberPhone})` : ""}
            </div>
            <div>
              <strong className="text-[#141414]">Host:</strong> {booking.hostName}{" "}
              {booking.hostUpiId ? `(UPI: ${booking.hostUpiId})` : "(No UPI set)"}
            </div>
            <div className="flex items-start gap-1">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#141414]" />
              <span>
                <strong className="text-[#141414]">{booking.venueName}</strong> —{" "}
                {booking.venueAddress}
              </span>
            </div>
            <div>
              <strong className="text-[#141414]">Payment ID:</strong>{" "}
              <span className="font-mono">{booking.razorpayPaymentId || "Wallet / N/A"}</span>
            </div>
            <div>
              <strong className="text-[#141414]">Scheduled:</strong>{" "}
              {new Date(booking.scheduledDate).toLocaleString("en-IN")} | Created{" "}
              {new Date(booking.createdAt).toLocaleDateString("en-IN")}
            </div>
            {booking.hostScore !== null && (
              <div>
                <strong className="text-[#141414]">Host Feedback:</strong> {booking.hostScore}/5{" "}
                {booking.hostComment ? `— ${booking.hostComment}` : ""}
              </div>
            )}
          </div>
        </div>

        {/* Admin Override Controls */}
        <div className="rounded-2xl border-2 border-[#141414] bg-white p-4 shadow-[2px_2px_0_#141414]">
          <h4 className="font-display text-sm font-black text-[#141414]">
            Booking Actions
          </h4>
          <p className="mt-0.5 text-xs text-[#5C5954]">
            Update booking status or refund the member.
          </p>

          {feedback && (
            <div
              className={`mt-3 rounded-xl border-2 border-[#141414] px-3 py-2 text-xs font-bold ${
                feedback.type === "ok"
                  ? "bg-[#C6F432] text-[#141414]"
                  : "bg-[#FFE4E6] text-[#9F1239]"
              }`}
            >
              {feedback.msg}
            </div>
          )}

          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Optional note or reason..."
            className="mt-3 w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-2 text-xs font-semibold focus:bg-white focus:outline-none"
          />

          <div className="mt-3 flex flex-wrap gap-2">
            {booking.status !== "COMPLETED" && booking.status !== "CANCELLED" && (
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => runAction("force_complete")}
                className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#141414] bg-[#C6F432] px-3 py-2 text-xs font-black text-[#141414] shadow-[2px_2px_0_#141414] disabled:opacity-50"
              >
                {busyAction === "force_complete" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                Mark Done & Pay Host
              </button>
            )}

            {booking.escrowStatus !== "REFUNDED_TO_MEMBER" && (
              <>
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() => runAction("cancel_refund", 1)}
                  className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#141414] bg-[#FFE4E6] px-3 py-2 text-xs font-extrabold text-[#9F1239] disabled:opacity-50"
                >
                  {busyAction === "cancel_refund1" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="h-3.5 w-3.5" />
                  )}
                  Cancel & Full Refund
                </button>

                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() => runAction("cancel_refund", 0.75)}
                  className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#141414] bg-[#FEF3C7] px-3 py-2 text-xs font-extrabold text-[#92400E] disabled:opacity-50"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Cancel & 75% Refund
                </button>
              </>
            )}

            {booking.escrowStatus !== "DISPUTED" && (
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => runAction("mark_disputed")}
                className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#141414] bg-white px-3 py-2 text-xs font-extrabold text-[#141414] disabled:opacity-50"
              >
                <AlertOctagon className="h-3.5 w-3.5" />
                Mark Issue
              </button>
            )}
          </div>
        </div>

        {/* Chat Audit Transcript */}
        <div className="rounded-2xl border-2 border-[#141414] bg-white p-4 shadow-[2px_2px_0_#141414]">
          <div className="flex items-center justify-between">
            <h4 className="font-display text-sm font-black text-[#141414]">
              Chat History ({booking.chatCount})
            </h4>
            {booking.redactedChatCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#141414] bg-[#FFE4E6] px-2 py-0.5 text-[10px] font-black text-[#9F1239]">
                <MessageSquareWarning className="h-3 w-3" />
                {booking.redactedChatCount} Redacted
              </span>
            )}
          </div>

          {booking.chats.length === 0 ? (
            <p className="mt-3 text-xs text-[#5C5954]">
              No chat messages exchanged for this booking yet.
            </p>
          ) : (
            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
              {booking.chats.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-xl border p-2.5 text-xs ${
                    msg.isRedacted
                      ? "border-[#E11D48] bg-[#FFE4E6]/60"
                      : "border-[#141414]/25 bg-[#FFF8EE]"
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#5C5954]">
                    <span>
                      {msg.senderName} ({msg.senderRole})
                    </span>
                    <span className="font-mono">
                      {new Date(msg.sentAt).toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="mt-1 font-medium text-[#141414]">{msg.content}</p>
                  {msg.isRedacted && (
                    <div className="mt-1 text-[10px] font-extrabold text-[#9F1239]">
                      PII Filter Triggered: {msg.redactionReason || "Contact details redacted"}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DetailDrawer>
  );
}
