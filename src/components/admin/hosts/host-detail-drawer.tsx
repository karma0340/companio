"use client";

import React, { useEffect, useState } from "react";
import { Check, Loader2, ShieldAlert, ShieldCheck, Wallet } from "lucide-react";
import { DetailDrawer } from "@/components/admin/shared/detail-drawer";
import { StatusBadge } from "@/components/admin/shared/status-badge";
import { HostAvatar } from "@/components/ui/host-avatar";
import type { AdminCityOption, AdminHostRow } from "@/lib/admin/hosts-queries";

interface HostDetailDrawerProps {
  host: AdminHostRow | null;
  cities: AdminCityOption[];
  onClose: () => void;
  onSaved: () => void;
}

export function HostDetailDrawer({
  host,
  cities,
  onClose,
  onSaved,
}: HostDetailDrawerProps) {
  const [displayName, setDisplayName] = useState("");
  const [hourlyRate, setHourlyRate] = useState(499);
  const [hostLevel, setHostLevel] = useState("NEW");
  const [cityId, setCityId] = useState("");
  const [locality, setLocality] = useState("");
  const [upiId, setUpiId] = useState("");
  const [bio, setBio] = useState("");
  const [isAvailable, setIsAvailable] = useState(true);
  const [photoVerified, setPhotoVerified] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  useEffect(() => {
    if (!host) return;
    setDisplayName(host.displayName);
    setHourlyRate(host.hourlyRate);
    setHostLevel(host.hostLevel);
    setCityId(host.cityId);
    setLocality(host.locality || "");
    setUpiId(host.upiId || "");
    setBio(host.bio);
    setIsAvailable(host.isAvailable);
    setPhotoVerified(host.photoVerified);
    setFeedback(null);
  }, [host]);

  if (!host) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!host) return;
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/hosts/${host.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          hourlyRate: Number(hourlyRate),
          hostLevel,
          cityId,
          locality,
          upiId,
          bio,
          isAvailable,
          photoVerified,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: "err", msg: data.error || "Update failed." });
        return;
      }
      setFeedback({ type: "ok", msg: "Host profile saved and audited." });
      onSaved();
    } catch {
      setFeedback({ type: "err", msg: "Network error while saving host profile." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <DetailDrawer
      open={Boolean(host)}
      onClose={onClose}
      title={`${host.displayName} (${host.maskedName})`}
      subtitle={`Host ID: ${host.id} | ${host.isSeeded ? "Managed Account" : "Genuine Host"}`}
    >
      <div className="space-y-5">
        {/* Identity Summary */}
        <div className="flex items-center gap-3 sm:gap-4 rounded-2xl border-2 border-[#141414] bg-white p-3.5 sm:p-4 shadow-[2px_2px_0_#141414]">
          <div className="relative h-14 w-14 sm:h-16 sm:w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-[#141414]">
            <HostAvatar
              name={host.displayName}
              avatarUrl={host.avatarUrl}
              gender={host.gender}
              size="lg"
              sizes="64px"
            />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={host.isAvailable ? "ACTIVE" : "PAUSED"} />
              <StatusBadge
                status={host.photoVerified ? "APPROVED" : "PENDING"}
                label={host.photoVerified ? "Photo Verified" : "Unverified Photo"}
              />
              {host.isSuspended && <StatusBadge status="FAILED" label="Suspended" />}
            </div>
            <div className="text-xs font-semibold text-[#5C5954]">
              {host.phone || "No phone"} {host.email ? `| ${host.email}` : ""}
            </div>
            <div className="flex flex-wrap gap-3 pt-1 text-xs font-bold text-[#141414]">
              <span className="inline-flex items-center gap-1">
                <Wallet className="h-3.5 w-3.5" />
                Wallet: ₹{Math.round(host.walletBalance).toLocaleString("en-IN")}
              </span>
              <span>Meetups: {host.completedMeetups}</span>
              <span>Rating: {host.ratingAverage.toFixed(1)} ({host.totalReviews})</span>
            </div>
          </div>
        </div>

        {feedback && (
          <div
            className={`flex items-center gap-2 rounded-xl border-2 border-[#141414] px-3.5 py-2.5 text-xs font-bold ${
              feedback.type === "ok"
                ? "bg-[#C6F432] text-[#141414]"
                : "bg-[#FFE4E6] text-[#9F1239]"
            }`}
          >
            {feedback.type === "ok" ? (
              <Check className="h-4 w-4 shrink-0" />
            ) : (
              <ShieldAlert className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.msg}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-extrabold uppercase tracking-wider text-[#141414]">
                Display Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                className="w-full rounded-xl border-2 border-[#141414] bg-white px-3 py-2 text-sm font-semibold focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-extrabold uppercase tracking-wider text-[#141414]">
                Hourly Rate (INR)
              </label>
              <input
                type="number"
                min={199}
                max={9999}
                value={hourlyRate}
                onChange={(e) => setHourlyRate(Number(e.target.value))}
                required
                className="w-full rounded-xl border-2 border-[#141414] bg-white px-3 py-2 font-mono text-sm font-bold tabular-nums focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-extrabold uppercase tracking-wider text-[#141414]">
                Host Tier Level
              </label>
              <select
                value={hostLevel}
                onChange={(e) => setHostLevel(e.target.value)}
                className="w-full rounded-xl border-2 border-[#141414] bg-white px-3 py-2 text-sm font-bold focus:outline-none"
              >
                <option value="NEW">NEW</option>
                <option value="RISING">RISING</option>
                <option value="TOP">TOP</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-extrabold uppercase tracking-wider text-[#141414]">
                City Hub
              </label>
              <select
                value={cityId}
                onChange={(e) => setCityId(e.target.value)}
                className="w-full rounded-xl border-2 border-[#141414] bg-white px-3 py-2 text-sm font-bold focus:outline-none"
              >
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-extrabold uppercase tracking-wider text-[#141414]">
                Locality / Area
              </label>
              <input
                type="text"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                placeholder="e.g. Indiranagar"
                className="w-full rounded-xl border-2 border-[#141414] bg-white px-3 py-2 text-sm font-semibold focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-extrabold uppercase tracking-wider text-[#141414]">
                Payout UPI ID
              </label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="name@okaxis"
                className="w-full rounded-xl border-2 border-[#141414] bg-white px-3 py-2 font-mono text-sm font-semibold focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-extrabold uppercase tracking-wider text-[#141414]">
              Public Bio
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-xl border-2 border-[#141414] bg-white px-3 py-2 text-sm font-medium focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-between rounded-xl border-2 border-[#141414] bg-white px-3.5 py-2.5">
              <span className="text-xs font-extrabold text-[#141414]">Accepting Bookings</span>
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="h-4 w-4 accent-[#141414]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border-2 border-[#141414] bg-white px-3.5 py-2.5">
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#141414]">
                <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
                Photo Verified Badge
              </span>
              <input
                type="checkbox"
                checked={photoVerified}
                onChange={(e) => setPhotoVerified(e.target.checked)}
                className="h-4 w-4 accent-[#141414]"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border-2 border-[#141414] bg-white px-4 py-2 text-xs font-extrabold text-[#141414]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl border-2 border-[#141414] bg-[#C6F432] px-5 py-2 text-xs font-black text-[#141414] shadow-[2px_2px_0_#141414] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save Host Changes
            </button>
          </div>
        </form>
      </div>
    </DetailDrawer>
  );
}
