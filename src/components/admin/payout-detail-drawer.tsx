"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  X,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Copy,
  Check,
  Send,
  Building2,
  Phone,
  ShieldCheck,
  User,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import type { AdminPayoutItem } from "@/lib/admin-payout-queries";

interface PayoutDetailDrawerProps {
  payout: AdminPayoutItem | null;
  isOpen: boolean;
  onClose: () => void;
  onPayoutSuccess?: () => void;
}

export function PayoutDetailDrawer({
  payout,
  isOpen,
  onClose,
  onPayoutSuccess,
}: PayoutDetailDrawerProps) {
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [isReleasing, setIsReleasing] = useState(false);
  const [referenceInput, setReferenceInput] = useState("");
  const [confirmEarlyOverride, setConfirmEarlyOverride] = useState(false);
  const [actionMessage, setActionMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  if (!isOpen || !payout) return null;

  const handleCopy = (text: string, type: "upi" | "phone") => {
    navigator.clipboard.writeText(text);
    if (type === "upi") {
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } else {
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 2000);
    }
  };

  const isPaidOut = payout.escrowStatus === "RELEASED_TO_HOST";
  const isReady = !isPaidOut && payout.isHoldCleared && !payout.hasActiveDispute;
  const isInHold = !isPaidOut && !payout.isHoldCleared && !payout.hasActiveDispute;
  const isDisputed = payout.hasActiveDispute;

  const handleReleasePayout = async () => {
    setIsReleasing(true);
    setActionMessage(null);

    try {
      const res = await fetch("/api/admin/payouts/release", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: payout.bookingId,
          referenceId: referenceInput.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to release payout.");
      }

      setActionMessage({ type: "success", text: data.message });
      setTimeout(() => {
        if (onPayoutSuccess) onPayoutSuccess();
        onClose();
      }, 1500);
    } catch (err: any) {
      setActionMessage({ type: "error", text: err.message || "Failed to release payout." });
    } finally {
      setIsReleasing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-xs flex justify-end transition-opacity">
      <div
        className="relative w-full max-w-xl bg-[#FFF8EE] min-h-screen h-full flex flex-col border-l-2 border-[#141414] shadow-2xl overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="p-5 border-b-2 border-[#141414] bg-white flex items-center justify-between sticky top-0 z-10">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-neutral-500">
                Booking #{payout.bookingNumber}
              </span>
              {isPaidOut && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-[#E6F9D5] text-[#246115] border border-[#246115]/30">
                  <CheckCircle2 className="w-3 h-3" /> Paid Out
                </span>
              )}
              {isReady && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-[#C6F432] text-[#141414] border border-[#141414]">
                  <CheckCircle2 className="w-3 h-3" /> Ready to Pay
                </span>
              )}
              {isInHold && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-[#FFF1C2] text-[#8C6B00] border border-[#8C6B00]/30">
                  <Clock className="w-3 h-3" /> In 48h Safety Hold ({payout.hoursRemainingInHold}h left)
                </span>
              )}
              {isDisputed && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-[#FEE2E2] text-[#DC2626] border border-[#DC2626]/30">
                  <AlertTriangle className="w-3 h-3" /> Disputed / Blocked
                </span>
              )}
            </div>
            <h2 className="text-xl font-black text-[#141414] mt-1">Host Payout Summary</h2>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-lg border-2 border-[#141414] bg-white flex items-center justify-center hover:bg-neutral-100 transition-colors cursor-pointer shadow-brutal-sm"
          >
            <X className="w-5 h-5 text-[#141414]" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 flex-1">
          {/* Action Notification */}
          {actionMessage && (
            <div
              className={`p-4 rounded-xl border-2 ${
                actionMessage.type === "success"
                  ? "bg-[#E6F9D5] border-[#246115] text-[#246115]"
                  : "bg-[#FEE2E2] border-[#DC2626] text-[#DC2626]"
              } font-bold text-sm flex items-center gap-2`}
            >
              {actionMessage.type === "success" ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
              {actionMessage.text}
            </div>
          )}

          {/* Host Companion Card */}
          <div className="bg-white rounded-2xl p-4 border-2 border-[#141414] shadow-brutal-sm flex items-center gap-4">
            <div className="relative w-14 h-14 rounded-xl overflow-hidden border-2 border-[#141414] shrink-0">
              <Image
                src={payout.companionAvatar}
                alt={payout.companionName}
                fill
                className="object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-black text-[#141414] text-lg leading-tight truncate">
                {payout.companionName}
              </h3>
              <p className="text-xs font-bold text-neutral-500 mt-0.5">
                Host in {payout.city} • Meetup with {payout.memberName}
              </p>
              <div className="flex items-center gap-3 mt-2 text-xs font-medium text-neutral-600">
                <span className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-neutral-400" />
                  {payout.companionPhone}
                </span>
                <button
                  onClick={() => handleCopy(payout.companionPhone, "phone")}
                  className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                >
                  {copiedPhone ? "Copied!" : "Copy"}
                </button>
              </div>
            </div>
          </div>

          {/* Payout Banking Details Card */}
          <div className="bg-white rounded-2xl p-5 border-2 border-[#141414] shadow-brutal-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#C6F432] border border-[#141414] flex items-center justify-center font-black text-xs">
                  ₹
                </div>
                <h4 className="font-black text-sm uppercase tracking-wider text-[#141414]">
                  Host Payment Details
                </h4>
              </div>
              <span className="text-xs font-bold px-2 py-0.5 rounded bg-neutral-100 text-neutral-600 border border-neutral-300">
                Direct UPI
              </span>
            </div>

            {/* UPI ID Box */}
            <div className="bg-[#FFF8EE] rounded-xl p-3.5 border-2 border-[#141414] flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black uppercase text-neutral-500">Receiver UPI ID</p>
                <p className="font-mono font-black text-[#141414] text-base mt-0.5 break-all">
                  {payout.upiId}
                </p>
              </div>
              <button
                onClick={() => handleCopy(payout.upiId, "upi")}
                className="px-3 py-1.5 rounded-lg border-2 border-[#141414] bg-white hover:bg-neutral-50 font-bold text-xs flex items-center gap-1.5 shrink-0 shadow-brutal-sm cursor-pointer"
              >
                {copiedUpi ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-green-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy UPI
                  </>
                )}
              </button>
            </div>

            {/* Bank details if available */}
            {payout.bankAccount && (
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-neutral-200 text-xs">
                <div>
                  <span className="text-neutral-500 block">Bank Account:</span>
                  <span className="font-mono font-bold text-[#141414]">{payout.bankAccount}</span>
                </div>
                <div>
                  <span className="text-neutral-500 block">IFSC Code:</span>
                  <span className="font-mono font-bold text-[#141414]">{payout.bankIfsc || "N/A"}</span>
                </div>
              </div>
            )}
          </div>

          {/* Money Breakdown Card */}
          <div className="bg-white rounded-2xl p-5 border-2 border-[#141414] shadow-brutal-sm space-y-3">
            <h4 className="font-black text-xs uppercase tracking-wider text-neutral-500">
              Transaction Breakdown
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between items-center text-neutral-600">
                <span>Total Collected from Member:</span>
                <span className="font-bold text-[#141414]">₹{payout.totalPaidByMember}</span>
              </div>
              <div className="flex justify-between items-center text-neutral-600">
                <span>Meetzy Platform Fee (25%):</span>
                <span className="font-bold text-neutral-500">-₹{payout.platformFee}</span>
              </div>
              <div className="flex justify-between items-center text-neutral-600">
                <span>Govt GST (5%):</span>
                <span className="font-bold text-neutral-500">-₹{payout.gstAmount}</span>
              </div>
              <div className="pt-2 border-t-2 border-[#141414] flex justify-between items-center">
                <span className="font-black text-base text-[#141414]">Net Host Payout (70%):</span>
                <span className="text-xl font-black text-[#141414] bg-[#C6F432] px-2.5 py-0.5 rounded-lg border border-[#141414]">
                  ₹{payout.companionFee}
                </span>
              </div>
            </div>
          </div>

          {/* 48-Hour Cooling Timeline */}
          <div className="bg-white rounded-2xl p-5 border-2 border-[#141414] shadow-brutal-sm space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-black text-xs uppercase tracking-wider text-neutral-500">
                48-Hour Safety Timeline
              </h4>
              <span className="text-[11px] font-bold text-neutral-500">
                Mandatory Escrow Hold
              </span>
            </div>

            <div className="relative pl-6 space-y-5 border-l-2 border-neutral-200 ml-2">
              {/* Step 1: Meetup Ended */}
              <div className="relative">
                <div className="absolute -left-[31px] top-0 w-6 h-6 rounded-full bg-[#E6F9D5] border-2 border-[#246115] flex items-center justify-center">
                  <Check className="w-3.5 h-3.5 text-[#246115]" />
                </div>
                <p className="font-bold text-xs text-[#141414]">Meetup Finished</p>
                <p className="text-[11px] text-neutral-500">
                  {new Date(payout.sessionEndedAt).toLocaleString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>

              {/* Step 2: 48h Cooling Window */}
              <div className="relative">
                <div
                  className={`absolute -left-[31px] top-0 w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                    payout.isHoldCleared
                      ? "bg-[#E6F9D5] border-[#246115] text-[#246115]"
                      : "bg-[#FFF1C2] border-[#8C6B00] text-[#8C6B00]"
                  }`}
                >
                  {payout.isHoldCleared ? <Check className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                </div>
                <p className="font-bold text-xs text-[#141414]">
                  48-Hour Safety Cooling Window
                </p>
                <p className="text-[11px] text-neutral-500">
                  {payout.isHoldCleared ? (
                    <span className="text-green-700 font-bold">48 hours successfully cleared with zero disputes.</span>
                  ) : (
                    <span className="text-amber-700 font-bold">
                      Hold expires in {payout.hoursRemainingInHold} hours (
                      {new Date(payout.coolingEndsAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                      )
                    </span>
                  )}
                </p>
              </div>

              {/* Step 3: Safety Status */}
              <div className="relative">
                <div
                  className={`absolute -left-[31px] top-0 w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                    !payout.hasActiveDispute
                      ? "bg-[#E6F9D5] border-[#246115] text-[#246115]"
                      : "bg-[#FEE2E2] border-[#DC2626] text-[#DC2626]"
                  }`}
                >
                  {!payout.hasActiveDispute ? (
                    <ShieldCheck className="w-3.5 h-3.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  )}
                </div>
                <p className="font-bold text-xs text-[#141414]">Dispute Verification</p>
                <p className="text-[11px] text-neutral-500">
                  {payout.hasActiveDispute ? (
                    <span className="text-red-600 font-bold">
                      Active safety alert or dispute filed! Payout is held until investigation concludes.
                    </span>
                  ) : (
                    <span>0 complaints or safety incidents reported.</span>
                  )}
                </p>
              </div>

              {/* Step 4: Disbursed */}
              <div className="relative">
                <div
                  className={`absolute -left-[31px] top-0 w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                    isPaidOut
                      ? "bg-[#C6F432] border-[#141414] text-[#141414]"
                      : "bg-neutral-100 border-neutral-300 text-neutral-400"
                  }`}
                >
                  <Send className="w-3 h-3" />
                </div>
                <p className="font-bold text-xs text-[#141414]">Release to Host UPI</p>
                <p className="text-[11px] text-neutral-500">
                  {isPaidOut ? "Disbursed to companion bank/UPI." : "Pending payout release."}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Action Footer */}
        <div className="p-5 border-t-2 border-[#141414] bg-white sticky bottom-0 z-10 space-y-3">
          {isPaidOut ? (
            <div className="w-full py-3 bg-[#E6F9D5] border-2 border-[#246115] rounded-xl text-center font-black text-sm text-[#246115] flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> ₹{payout.companionFee} Released to {payout.companionName}
            </div>
          ) : isDisputed ? (
            <div className="w-full py-3 bg-[#FEE2E2] border-2 border-[#DC2626] rounded-xl text-center font-bold text-xs text-[#DC2626] flex items-center justify-center gap-2">
              <AlertTriangle className="w-4 h-4" /> Escrow Locked: Investigate Safety Incident First
            </div>
          ) : isInHold && !confirmEarlyOverride ? (
            <div className="space-y-2">
              <button
                onClick={() => setConfirmEarlyOverride(true)}
                className="w-full py-3 bg-amber-100 hover:bg-amber-200 text-amber-900 border-2 border-[#141414] rounded-xl font-black text-xs uppercase tracking-wider shadow-brutal-sm transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Clock className="w-4 h-4" /> Release Early (Hold has {payout.hoursRemainingInHold}h left)
              </button>
              <p className="text-[10px] text-center font-bold text-neutral-500">
                Recommended: wait until 48-hour hold ends to protect against dispute reports.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {confirmEarlyOverride && (
                <div className="p-3 bg-amber-50 border-2 border-amber-300 rounded-xl text-xs font-bold text-amber-800">
                  ⚠️ Operator Override: You are releasing ₹{payout.companionFee} before the 48-hour cooling period is finished. Confirm below.
                </div>
              )}
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Optional UPI Bank Ref (e.g. 524019283)"
                  value={referenceInput}
                  onChange={(e) => setReferenceInput(e.target.value)}
                  className="flex-1 px-3 py-2.5 rounded-xl border-2 border-[#141414] bg-[#FFF8EE] text-xs font-mono font-bold focus:outline-hidden"
                />
                <button
                  onClick={handleReleasePayout}
                  disabled={isReleasing}
                  className="px-5 py-2.5 bg-[#C6F432] hover:bg-[#b5e028] text-[#141414] border-2 border-[#141414] rounded-xl font-black text-xs uppercase tracking-wider shadow-brutal-sm transition-all cursor-pointer flex items-center gap-2 disabled:opacity-50 shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  {isReleasing ? "Releasing..." : `Pay ₹${payout.companionFee}`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
