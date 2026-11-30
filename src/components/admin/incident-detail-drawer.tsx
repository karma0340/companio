"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  X,
  AlertTriangle,
  Phone,
  MapPin,
  ExternalLink,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  Clock,
  User,
  Coffee,
  Check,
  Copy,
  Flame,
  HelpCircle,
} from "lucide-react";
import type { AdminSafetyAlertItem } from "@/lib/admin-safety-queries";

interface IncidentDetailDrawerProps {
  alert: AdminSafetyAlertItem | null;
  isOpen: boolean;
  onClose: () => void;
  onStatusUpdated?: (alertId: string, newStatus: string) => void;
}

export function IncidentDetailDrawer({
  alert,
  isOpen,
  onClose,
  onStatusUpdated,
}: IncidentDetailDrawerProps) {
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [showResolveModal, setShowResolveModal] = useState<"RESOLVED" | "FALSE_ALARM" | null>(null);
  const [bannerMessage, setBannerMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  if (!isOpen || !alert) return null;

  const handleCopy = (phone: string, id: string) => {
    navigator.clipboard.writeText(phone);
    setCopiedPhone(id);
    setTimeout(() => setCopiedPhone(null), 2000);
  };

  const handleUpdateStatus = async (status: "INVESTIGATING" | "RESOLVED" | "FALSE_ALARM") => {
    setIsUpdating(true);
    setBannerMessage(null);

    try {
      const res = await fetch("/api/admin/safety/alert-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          alertId: alert.id,
          status,
          notes: resolutionNotes.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update safety alert.");
      }

      setBannerMessage({ type: "success", text: data.message });
      if (onStatusUpdated) onStatusUpdated(alert.id, status);
      setShowResolveModal(null);
      setResolutionNotes("");

      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err: any) {
      setBannerMessage({ type: "error", text: err.message || "Failed to update alert." });
    } finally {
      setIsUpdating(false);
    }
  };

  const isUrgent = alert.status === "ACTIVE";
  const isInvestigating = alert.status === "INVESTIGATING";
  const isResolved = alert.status === "RESOLVED";
  const isFalseAlarm = alert.status === "FALSE_ALARM";

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-xs flex justify-end transition-opacity">
      <div
        className="relative w-full max-w-xl bg-[#FFF8EE] min-h-screen h-full flex flex-col border-l-2 border-[#141414] shadow-2xl overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className={`p-5 border-b-2 border-[#141414] flex items-center justify-between sticky top-0 z-10 ${
          isUrgent ? "bg-[#FEE2E2]" : "bg-white"
        }`}>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-neutral-600">
                Booking #{alert.bookingNumber}
              </span>
              {isUrgent && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-[#DC2626] text-white border border-[#141414] animate-pulse">
                  <Flame className="w-3.5 h-3.5" /> Emergency SOS Active
                </span>
              )}
              {isInvestigating && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-[#FFF1C2] text-[#8C6B00] border border-[#8C6B00]/40">
                  <Clock className="w-3 h-3" /> Under Investigation
                </span>
              )}
              {isResolved && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-[#E6F9D5] text-[#246115] border border-[#246115]/40">
                  <CheckCircle2 className="w-3 h-3" /> Resolved & Safe
                </span>
              )}
              {isFalseAlarm && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-neutral-100 text-neutral-600 border border-neutral-300">
                  <HelpCircle className="w-3 h-3" /> False Alarm
                </span>
              )}
            </div>
            <h2 className="text-xl font-black text-[#141414] mt-1">Incident Control Room</h2>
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
          {bannerMessage && (
            <div
              className={`p-4 rounded-xl border-2 ${
                bannerMessage.type === "success"
                  ? "bg-[#E6F9D5] border-[#246115] text-[#246115]"
                  : "bg-[#FEE2E2] border-[#DC2626] text-[#DC2626]"
              } font-bold text-sm flex items-center gap-2`}
            >
              {bannerMessage.type === "success" ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
              {bannerMessage.text}
            </div>
          )}

          {/* Emergency Alert Banner */}
          <div className="bg-white rounded-2xl p-5 border-2 border-[#141414] shadow-brutal-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-neutral-500">
                Alert Trigger Source
              </span>
              <span className={`text-xs font-black px-2.5 py-0.5 rounded-full border border-[#141414] ${
                alert.triggeredByRole === "MEMBER" ? "bg-[#C6F432] text-[#141414]" : "bg-purple-100 text-purple-900"
              }`}>
                Triggered by {alert.triggeredByRole === "MEMBER" ? "Member" : "Host Companion"}
              </span>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <div className="w-11 h-11 rounded-xl bg-red-100 border-2 border-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h3 className="font-black text-[#141414] text-base">{alert.triggeredByName}</h3>
                <p className="text-xs font-bold text-neutral-500 mt-0.5">
                  Triggered on {new Date(alert.createdAt).toLocaleString("en-IN", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            </div>

            {/* Quick 1-Click Dial Caller */}
            <div className="pt-2 flex gap-2">
              <a
                href={`tel:${alert.triggeredByPhone}`}
                className="flex-1 py-2.5 bg-[#DC2626] hover:bg-[#b91c1c] text-white border-2 border-[#141414] rounded-xl font-black text-xs uppercase tracking-wider shadow-brutal-sm flex items-center justify-center gap-2 cursor-pointer transition-transform active:translate-y-0.5"
              >
                <Phone className="w-4 h-4" /> Call {alert.triggeredByName.split(" ")[0]} ({alert.triggeredByPhone})
              </a>
              <button
                onClick={() => handleCopy(alert.triggeredByPhone, "caller")}
                className="px-3.5 py-2.5 bg-white hover:bg-neutral-50 border-2 border-[#141414] rounded-xl font-bold text-xs shadow-brutal-sm cursor-pointer flex items-center gap-1"
                title="Copy Phone"
              >
                {copiedPhone === "caller" ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* GPS Coordinates & Google Maps Link */}
          <div className="bg-white rounded-2xl p-5 border-2 border-[#141414] shadow-brutal-sm space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-red-600" />
                <h4 className="font-black text-xs uppercase tracking-wider text-[#141414]">
                  Live Panic GPS Location
                </h4>
              </div>
              <span className="text-[10px] font-bold text-neutral-400">Recorded at SOS Trigger</span>
            </div>

            {alert.latitude && alert.longitude ? (
              <div className="bg-[#FFF8EE] rounded-xl p-3.5 border-2 border-[#141414] space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-black uppercase text-neutral-500">Coordinates</p>
                    <p className="font-mono font-bold text-xs text-[#141414]">
                      {alert.latitude.toFixed(5)}, {alert.longitude.toFixed(5)}
                    </p>
                  </div>
                  <a
                    href={alert.googleMapsUrl || `https://www.google.com/maps/search/?api=1&query=${alert.latitude},${alert.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-lg border-2 border-[#141414] bg-[#C6F432] font-black text-xs flex items-center gap-1.5 shadow-brutal-xs cursor-pointer hover:bg-[#b8e82a]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Open Google Maps
                  </a>
                </div>
                <p className="text-[11px] font-bold text-neutral-600">
                  Scheduled Venue: <strong>{alert.venueName}</strong> ({alert.city})
                </p>
              </div>
            ) : (
              <div className="p-3 bg-neutral-100 rounded-xl text-xs font-bold text-neutral-600 border border-neutral-300">
                GPS coordinates were not available. Scheduled venue was: <strong>{alert.venueName}</strong> ({alert.city}).
              </div>
            )}
          </div>

          {/* Both Parties Involved Card */}
          <div className="bg-white rounded-2xl p-5 border-2 border-[#141414] shadow-brutal-sm space-y-4">
            <h4 className="font-black text-xs uppercase tracking-wider text-neutral-500">
              Meetup Participants Contact
            </h4>

            {/* Companion Contact */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#FFF8EE] border-2 border-[#141414]">
              <div className="flex items-center gap-3">
                <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-[#141414] shrink-0">
                  <Image
                    src={alert.companionAvatar}
                    alt={alert.companionName}
                    fill
                    className="object-cover"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-black text-xs text-[#141414]">{alert.companionName}</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-purple-100 text-purple-900 border border-purple-300">
                      Host
                    </span>
                  </div>
                  <p className="font-mono text-xs text-neutral-600 mt-0.5">{alert.companionPhone}</p>
                </div>
              </div>
              <a
                href={`tel:${alert.companionPhone}`}
                className="px-3 py-1.5 rounded-lg border-2 border-[#141414] bg-white hover:bg-neutral-50 font-bold text-xs flex items-center gap-1 shadow-brutal-xs cursor-pointer"
              >
                <Phone className="w-3 h-3 text-neutral-700" /> Call Host
              </a>
            </div>

            {/* Member Contact */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#FFF8EE] border-2 border-[#141414]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-neutral-100 border border-[#141414] flex items-center justify-center shrink-0">
                  <User className="w-5 h-5 text-neutral-600" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-black text-xs text-[#141414]">{alert.memberName}</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-[#C6F432] text-[#141414] border border-[#141414]">
                      Member
                    </span>
                  </div>
                  <p className="font-mono text-xs text-neutral-600 mt-0.5">{alert.memberPhone}</p>
                </div>
              </div>
              <a
                href={`tel:${alert.memberPhone}`}
                className="px-3 py-1.5 rounded-lg border-2 border-[#141414] bg-white hover:bg-neutral-50 font-bold text-xs flex items-center gap-1 shadow-brutal-xs cursor-pointer"
              >
                <Phone className="w-3 h-3 text-neutral-700" /> Call Member
              </a>
            </div>
          </div>

          {/* Automatic Escrow Freeze Banner */}
          <div className="bg-[#FFF8EE] rounded-2xl p-4 border-2 border-[#141414] shadow-brutal-sm flex items-start gap-3">
            <ShieldAlert className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h5 className="font-black text-xs uppercase tracking-wider text-[#141414]">
                Automated Escrow Safety Lock
              </h5>
              <p className="text-xs font-medium text-neutral-600 leading-relaxed">
                Meetup funds of <strong>₹{alert.totalAmount}</strong> are automatically frozen in escrow. The host cannot cash out until an operator investigates and marks the incident safe or resolved.
              </p>
            </div>
          </div>

          {/* Emergency Escalation Helpline Links */}
          <div className="border-t-2 border-[#141414] pt-4 space-y-2">
            <h5 className="font-black text-xs uppercase tracking-wider text-neutral-500">
              Emergency Escalation Helplines
            </h5>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <a
                href="tel:112"
                className="p-2.5 rounded-xl border-2 border-[#141414] bg-white hover:bg-neutral-50 font-black text-[#141414] flex items-center justify-between shadow-brutal-xs"
              >
                <span>Police / Emergency</span>
                <span className="font-mono bg-neutral-100 px-1.5 py-0.5 rounded border border-neutral-300">112</span>
              </a>
              <a
                href="tel:1091"
                className="p-2.5 rounded-xl border-2 border-[#141414] bg-white hover:bg-neutral-50 font-black text-[#141414] flex items-center justify-between shadow-brutal-xs"
              >
                <span>Women&apos;s Helpline</span>
                <span className="font-mono bg-neutral-100 px-1.5 py-0.5 rounded border border-neutral-300">1091</span>
              </a>
            </div>
          </div>
        </div>

        {/* Action Footer */}
        <div className="p-5 border-t-2 border-[#141414] bg-white sticky bottom-0 z-10 space-y-3">
          {showResolveModal ? (
            <div className="space-y-3">
              <div className="p-3 bg-neutral-50 border-2 border-[#141414] rounded-xl space-y-2">
                <p className="font-black text-xs text-[#141414]">
                  Confirm {showResolveModal === "RESOLVED" ? "Marking Safe & Resolved" : "Marking False Alarm"}
                </p>
                <textarea
                  placeholder="Optional resolution notes (e.g. Spoke with both parties, confirmed misunderstanding resolved)..."
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  className="w-full p-2.5 text-xs font-medium border-2 border-[#141414] rounded-lg bg-white focus:outline-hidden resize-none h-16"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowResolveModal(null)}
                  className="flex-1 py-2.5 rounded-xl border-2 border-[#141414] bg-white font-bold text-xs uppercase tracking-wider text-neutral-700 hover:bg-neutral-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleUpdateStatus(showResolveModal)}
                  disabled={isUpdating}
                  className="flex-1 py-2.5 rounded-xl border-2 border-[#141414] bg-[#C6F432] font-black text-xs uppercase tracking-wider text-[#141414] hover:bg-[#b8e82a] shadow-brutal-sm cursor-pointer disabled:opacity-50"
                >
                  {isUpdating ? "Saving..." : "Confirm & Save"}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {isUrgent && (
                <button
                  onClick={() => handleUpdateStatus("INVESTIGATING")}
                  disabled={isUpdating}
                  className="w-full py-3 bg-[#FFF1C2] hover:bg-[#ffe58f] text-[#8C6B00] border-2 border-[#141414] rounded-xl font-black text-xs uppercase tracking-wider shadow-brutal-sm transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <Clock className="w-4 h-4" /> Move to Under Investigation
                </button>
              )}

              <div className="flex gap-2">
                <button
                  onClick={() => setShowResolveModal("RESOLVED")}
                  disabled={isResolved || isUpdating}
                  className="flex-1 py-2.5 bg-[#C6F432] hover:bg-[#b8e82a] text-[#141414] border-2 border-[#141414] rounded-xl font-black text-xs uppercase tracking-wider shadow-brutal-sm transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" /> Mark Safe &amp; Resolved
                </button>
                <button
                  onClick={() => setShowResolveModal("FALSE_ALARM")}
                  disabled={isFalseAlarm || isUpdating}
                  className="px-4 py-2.5 bg-white hover:bg-neutral-100 text-neutral-700 border-2 border-[#141414] rounded-xl font-bold text-xs uppercase tracking-wider shadow-brutal-sm transition-all cursor-pointer disabled:opacity-50"
                >
                  False Alarm
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
