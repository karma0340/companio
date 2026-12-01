"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  Check,
  ExternalLink,
  Loader2,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
  Star,
  Trash2,
  Wallet,
} from "lucide-react";
import { DetailDrawer } from "@/components/admin/shared/detail-drawer";
import { StatusBadge } from "@/components/admin/shared/status-badge";
import { HostAvatar } from "@/components/ui/host-avatar";
import { isCustomHostPhoto } from "@/lib/avatar";
import type { AdminCityOption, AdminHostRow } from "@/lib/admin/hosts-queries";

interface HostFullDetails {
  withdrawableBalance: number;
  pendingSettlementBalance: number;
  lastActiveAt: string | null;
  createdAt: string;
  recentBookings: Array<{
    id: string;
    bookingNumber: string;
    status: string;
    escrowStatus: string;
    scheduledDate: string;
    totalAmount: number;
    companionFee: number;
    memberName: string;
    activityTitle: string;
  }>;
  reviews: Array<{
    id: string;
    score: number;
    comment: string | null;
    createdAt: string;
    memberName: string;
  }>;
}

interface HostDetailDrawerProps {
  host: AdminHostRow | null;
  cities: AdminCityOption[];
  onClose: () => void;
  onHostUpdated: (updated: Partial<AdminHostRow> & { id: string }) => void;
}

export function HostDetailDrawer({
  host,
  cities,
  onClose,
  onHostUpdated,
}: HostDetailDrawerProps) {
  const [tab, setTab] = useState<"edit" | "activity">("edit");
  const [displayName, setDisplayName] = useState("");
  const [age, setAge] = useState(24);
  const [gender, setGender] = useState("female");
  const [hourlyRate, setHourlyRate] = useState(499);
  const [hostLevel, setHostLevel] = useState("NEW");
  const [cityId, setCityId] = useState("");
  const [locality, setLocality] = useState("");
  const [upiId, setUpiId] = useState("");
  const [bio, setBio] = useState("");
  const [languagesText, setLanguagesText] = useState("");
  const [activitiesText, setActivitiesText] = useState("");
  const [isAvailable, setIsAvailable] = useState(true);
  const [photoVerified, setPhotoVerified] = useState(false);
  const [isSuspended, setIsSuspended] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState("");

  const [details, setDetails] = useState<HostFullDetails | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  useEffect(() => {
    if (!host) return;
    setTab("edit");
    setDisplayName(host.displayName);
    setAge(host.age);
    setGender(host.gender || "female");
    setHourlyRate(host.hourlyRate);
    setHostLevel(host.hostLevel);
    setCityId(host.cityId);
    setLocality(host.locality || "");
    setUpiId(host.upiId || "");
    setBio(host.bio);
    setLanguagesText((host.spokenLanguages || []).join(", "));
    setActivitiesText((host.acceptedActivities || []).join(", "));
    setIsAvailable(host.isAvailable);
    setPhotoVerified(host.photoVerified);
    setIsSuspended(host.isSuspended);
    setAvatarUrl(host.avatarUrl || "");
    setFeedback(null);
    setDetails(null);

    let cancelled = false;
    setLoadingDetails(true);
    fetch(`/api/admin/hosts/${host.id}`)
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled && json?.success && json.host) {
          setDetails({
            withdrawableBalance: json.host.withdrawableBalance ?? 0,
            pendingSettlementBalance: json.host.pendingSettlementBalance ?? 0,
            lastActiveAt: json.host.lastActiveAt || null,
            createdAt: json.host.createdAt,
            recentBookings: json.host.recentBookings || [],
            reviews: json.host.reviews || [],
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingDetails(false);
      });

    return () => {
      cancelled = true;
    };
  }, [host]);

  if (!host) return null;

  const hasPhoto = isCustomHostPhoto(avatarUrl);

  async function saveChanges(extraPayload: Record<string, unknown> = {}) {
    if (!host) return;
    setSaving(true);
    setFeedback(null);

    try {
      const spokenLanguages = languagesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const acceptedActivities = activitiesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch(`/api/admin/hosts/${host.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          age: Number(age),
          gender,
          hourlyRate: Number(hourlyRate),
          hostLevel,
          cityId,
          locality,
          upiId,
          bio,
          spokenLanguages,
          acceptedActivities,
          isAvailable,
          photoVerified,
          isSuspended,
          ...extraPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: "err", msg: data.error || "Could not save changes." });
        return;
      }

      if (extraPayload.clearAvatar) {
        setAvatarUrl("");
        setPhotoVerified(false);
      }
      if (typeof extraPayload.isSuspended === "boolean") {
        setIsSuspended(extraPayload.isSuspended);
        if (extraPayload.isSuspended) setIsAvailable(false);
      }

      setFeedback({ type: "ok", msg: "Host details updated." });
      onHostUpdated({
        id: host.id,
        ...data.host,
      });
    } catch {
      setFeedback({ type: "err", msg: "Network error while saving." });
    } finally {
      setSaving(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    saveChanges();
  }

  return (
    <DetailDrawer
      open={Boolean(host)}
      onClose={onClose}
      title={`${displayName || host.displayName} (${host.maskedName})`}
      subtitle={`${host.isSeeded ? "Demo Host" : "Real Host"} | Joined ${
        details?.createdAt ? new Date(details.createdAt).toLocaleDateString("en-IN") : "..."
      }`}
    >
      <div className="space-y-4">
        {/* Identity & Live Wallet Box */}
        <div className="rounded-2xl border-2 border-[#141414] bg-white p-3.5 sm:p-4 shadow-[2px_2px_0_#141414] space-y-3">
          <div className="flex items-center gap-3.5">
            <div className="relative h-14 w-14 sm:h-16 sm:w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-[#141414]">
              <HostAvatar
                name={displayName || host.displayName}
                avatarUrl={avatarUrl}
                gender={gender}
                size="lg"
                sizes="64px"
              />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <StatusBadge
                  status={isAvailable ? "ACTIVE" : "PAUSED"}
                  label={isAvailable ? "Open" : "Paused"}
                />
                <StatusBadge
                  status={photoVerified ? "APPROVED" : "PENDING"}
                  label={photoVerified ? "Verified" : "Unverified"}
                />
                <span className="rounded-full border border-[#141414]/25 bg-[#FFF8EE] px-2 py-0.5 text-[10px] font-bold text-[#141414]">
                  {hasPhoto ? "Photo Uploaded" : "Letter Icon"}
                </span>
                {host.isOnlineNow && <StatusBadge status="ACTIVE" label="Online Now" />}
                {isSuspended && <StatusBadge status="FAILED" label="Blocked" />}
              </div>
              <div className="text-xs font-semibold text-[#5C5954] truncate">
                {host.phone || "No phone"} {host.email ? `· ${host.email}` : ""}
              </div>
              <div className="text-[11px] text-[#5C5954]">
                Last active:{" "}
                {details?.lastActiveAt
                  ? new Date(details.lastActiveAt).toLocaleString("en-IN")
                  : host.isSeeded
                  ? "Demo profile"
                  : "Not recorded yet"}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#141414] bg-[#FFF8EE] p-2.5 text-center text-xs">
            <div>
              <div className="text-[10px] font-bold text-[#5C5954] uppercase">Wallet</div>
              <div className="font-mono font-black">
                ₹{Math.round(host.walletBalance).toLocaleString("en-IN")}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-[#5C5954] uppercase">Can Withdraw</div>
              <div className="font-mono font-black text-[#166534]">
                ₹{Math.round(details?.withdrawableBalance ?? 0).toLocaleString("en-IN")}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-[#5C5954] uppercase">Rating</div>
              <div className="font-mono font-black">
                {host.ratingAverage.toFixed(1)} ({host.totalReviews})
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <Link
              href={`/companions/${host.id}`}
              target="_blank"
              className="inline-flex items-center gap-1 rounded-lg border border-[#141414] bg-white px-2.5 py-1 text-[11px] font-bold hover:bg-[#FFD23F]"
            >
              Open Public Page <ExternalLink className="h-3 w-3" />
            </Link>

            <div className="flex flex-wrap gap-1.5">
              {hasPhoto && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveChanges({ clearAvatar: true })}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#141414] bg-white px-2.5 py-1 text-[11px] font-bold text-[#9F1239] hover:bg-[#FFE4E6]"
                >
                  <Trash2 className="h-3 w-3" />
                  Clear Photo
                </button>
              )}
              <button
                type="button"
                disabled={saving}
                onClick={() => saveChanges({ isSuspended: !isSuspended })}
                className={`inline-flex items-center gap-1 rounded-lg border border-[#141414] px-2.5 py-1 text-[11px] font-bold ${
                  isSuspended ? "bg-[#C6F432] text-[#141414]" : "bg-[#FFE4E6] text-[#9F1239]"
                }`}
              >
                <ShieldBan className="h-3 w-3" />
                {isSuspended ? "Unblock" : "Block Host"}
              </button>
            </div>
          </div>
        </div>

        {/* Tabs inside Drawer */}
        <div className="inline-flex w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] p-1">
          <button
            type="button"
            onClick={() => setTab("edit")}
            className={`flex-1 rounded-lg py-1.5 text-xs font-black ${
              tab === "edit" ? "bg-[#C6F432] text-[#141414] shadow-[1.5px_1.5px_0_#141414]" : "text-[#5C5954]"
            }`}
          >
            Edit Profile
          </button>
          <button
            type="button"
            onClick={() => setTab("activity")}
            className={`flex-1 rounded-lg py-1.5 text-xs font-black ${
              tab === "activity" ? "bg-[#FFD23F] text-[#141414] shadow-[1.5px_1.5px_0_#141414]" : "text-[#5C5954]"
            }`}
          >
            Bookings & Reviews ({(details?.recentBookings.length ?? 0) + (details?.reviews.length ?? 0)})
          </button>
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

        {tab === "edit" ? (
          <form onSubmit={handleFormSubmit} className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-extrabold uppercase text-[#141414]">
                  Name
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
                <label className="mb-1 block text-[11px] font-extrabold uppercase text-[#141414]">
                  Rate (INR / hr)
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
                <label className="mb-1 block text-[11px] font-extrabold uppercase text-[#141414]">
                  Age & Gender
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={18}
                    max={75}
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value))}
                    className="w-20 rounded-xl border-2 border-[#141414] bg-white px-2.5 py-2 font-mono text-sm font-bold"
                  />
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="flex-1 rounded-xl border-2 border-[#141414] bg-white px-2.5 py-2 text-xs font-bold"
                  >
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-extrabold uppercase text-[#141414]">
                  Level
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
                <label className="mb-1 block text-[11px] font-extrabold uppercase text-[#141414]">
                  City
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

              <div>
                <label className="mb-1 block text-[11px] font-extrabold uppercase text-[#141414]">
                  Area
                </label>
                <input
                  type="text"
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="e.g. Indiranagar"
                  className="w-full rounded-xl border-2 border-[#141414] bg-white px-3 py-2 text-sm font-semibold focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-extrabold uppercase text-[#141414]">
                UPI ID
              </label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="name@okaxis"
                className="w-full rounded-xl border-2 border-[#141414] bg-white px-3 py-2 font-mono text-sm font-semibold focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-extrabold uppercase text-[#141414]">
                  Languages (comma separated)
                </label>
                <input
                  type="text"
                  value={languagesText}
                  onChange={(e) => setLanguagesText(e.target.value)}
                  className="w-full rounded-xl border-2 border-[#141414] bg-white px-3 py-2 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-extrabold uppercase text-[#141414]">
                  Activities (comma separated)
                </label>
                <input
                  type="text"
                  value={activitiesText}
                  onChange={(e) => setActivitiesText(e.target.value)}
                  className="w-full rounded-xl border-2 border-[#141414] bg-white px-3 py-2 text-xs font-semibold"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-extrabold uppercase text-[#141414]">
                About Bio
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl border-2 border-[#141414] bg-white px-3 py-2 text-sm font-medium focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border-2 border-[#141414] bg-white px-3.5 py-2.5">
                <span className="text-xs font-extrabold text-[#141414]">Open for Bookings</span>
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
                  Verified Badge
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
                Close
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl border-2 border-[#141414] bg-[#C6F432] px-5 py-2 text-xs font-black text-[#141414] shadow-[2px_2px_0_#141414] disabled:opacity-60"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Changes
              </button>
            </div>
          </form>
        ) : loadingDetails ? (
          <div className="flex items-center justify-center gap-2 py-12 text-xs font-bold text-[#5C5954]">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading host bookings and reviews...
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl border-2 border-[#141414] bg-white p-4">
              <h4 className="flex items-center gap-1.5 font-display text-sm font-black">
                <CalendarClock className="h-4 w-4" />
                Recent Bookings ({details?.recentBookings.length ?? 0})
              </h4>
              {!details || details.recentBookings.length === 0 ? (
                <p className="mt-2 text-xs text-[#5C5954]">No bookings with members yet.</p>
              ) : (
                <div className="mt-3 space-y-2">
                  {details.recentBookings.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between rounded-xl border border-[#141414]/20 bg-[#FFF8EE] p-2.5 text-xs"
                    >
                      <div>
                        <div className="font-mono font-black">{b.bookingNumber}</div>
                        <div className="text-[#5C5954]">
                          {b.memberName} · {b.activityTitle}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-bold">₹{Math.round(b.totalAmount)}</div>
                        <StatusBadge status={b.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border-2 border-[#141414] bg-white p-4">
              <h4 className="flex items-center gap-1.5 font-display text-sm font-black">
                <Star className="h-4 w-4" />
                Reviews ({details?.reviews.length ?? 0})
              </h4>
              {!details || details.reviews.length === 0 ? (
                <p className="mt-2 text-xs text-[#5C5954]">No reviews yet.</p>
              ) : (
                <div className="mt-3 space-y-2">
                  {details.reviews.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl border border-[#141414]/20 bg-[#FFF8EE] p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span>{r.memberName}</span>
                        <span className="font-mono">{r.score}/5</span>
                      </div>
                      {r.comment && <p className="mt-1 text-[#5C5954]">{r.comment}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DetailDrawer>
  );
}
