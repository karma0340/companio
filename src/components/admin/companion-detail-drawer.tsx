"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  X,
  Star,
  MapPin,
  Clock,
  ShieldCheck,
  Coins,
  Check,
  AlertCircle,
  ExternalLink,
  Power,
  RefreshCw,
  Award,
  CalendarCheck,
  User,
  Coffee,
} from "lucide-react";
import type { AdminCompanionItem } from "@/lib/admin-companion-queries";

interface CompanionDetailDrawerProps {
  companion: AdminCompanionItem | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdated?: (companionId: string, updates: Partial<AdminCompanionItem>) => void;
}

export function CompanionDetailDrawer({
  companion,
  isOpen,
  onClose,
  onUpdated,
}: CompanionDetailDrawerProps) {
  const [rateInput, setRateInput] = useState<string>("");
  const [levelInput, setLevelInput] = useState<string>("VERIFIED");
  const [loadingRate, setLoadingRate] = useState(false);
  const [loadingToggle, setLoadingToggle] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (companion) {
      setRateInput(String(companion.hourlyRate));
      setLevelInput(companion.hostLevel || "VERIFIED");
      setActionError(null);
      setActionSuccess(null);
    }
  }, [companion]);

  if (!isOpen || !companion) return null;

  async function handleToggleAvailability() {
    if (!companion) return;
    setLoadingToggle(true);
    setActionError(null);
    setActionSuccess(null);

    const nextState = !companion.isAvailable;

    try {
      const res = await fetch("/api/admin/companions/toggle-availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companionId: companion.id,
          isAvailable: nextState,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setActionError(data.error || "Failed to update availability.");
        setLoadingToggle(false);
        return;
      }

      setActionSuccess(data.message);
      onUpdated?.(companion.id, { isAvailable: nextState });
    } catch {
      setActionError("Network error. Please try again.");
    } finally {
      setLoadingToggle(false);
    }
  }

  async function handleSaveRate() {
    if (!companion) return;
    const num = Number(rateInput);
    if (isNaN(num) || num < 199 || num > 5000) {
      setActionError("Rate must be between ₹199 and ₹5000.");
      return;
    }

    setLoadingRate(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      const res = await fetch("/api/admin/companions/update-rate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companionId: companion.id,
          hourlyRate: num,
          hostLevel: levelInput,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setActionError(data.error || "Failed to update rate.");
        setLoadingRate(false);
        return;
      }

      setActionSuccess(data.message);
      onUpdated?.(companion.id, { hourlyRate: num, hostLevel: levelInput });
    } catch {
      setActionError("Network error. Please try again.");
    } finally {
      setLoadingRate(false);
    }
  }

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
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl border-2 border-ink overflow-hidden shrink-0 shadow-brutal-xs">
              <img
                src={companion.avatarUrl}
                alt={companion.displayName}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider">
                  Companion Dossier
                </span>
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                    companion.isAvailable
                      ? "bg-lime border-ink text-ink"
                      : "bg-paper-deep border-ink/30 text-ink-soft"
                  }`}
                >
                  ● {companion.isAvailable ? "Live & Online" : "Paused / Offline"}
                </span>
              </div>
              <h2 className="text-xl font-display font-black text-ink mt-0.5">
                {companion.displayName} · {companion.age} yrs
              </h2>
            </div>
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

          {/* 1. Live Availability Toggle Switch */}
          <div className="bg-paper-deep rounded-2xl p-4 border-2 border-ink shadow-brutal-xs flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted block">
                Directory Availability Status
              </span>
              <p className="text-xs text-ink-soft mt-0.5">
                {companion.isAvailable
                  ? "Live on app: Members can view profile & book coffee meets"
                  : "Paused: Hidden from search, cannot receive new bookings"}
              </p>
            </div>

            <button
              onClick={handleToggleAvailability}
              disabled={loadingToggle}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border-2 transition-all shadow-brutal-xs flex items-center gap-1.5 disabled:opacity-50 shrink-0 ${
                companion.isAvailable
                  ? "bg-white text-danger border-danger hover:bg-danger-soft"
                  : "bg-lime text-ink border-ink hover:bg-lime-soft"
              }`}
            >
              {loadingToggle ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Power className="w-3.5 h-3.5" />
              )}
              <span>{companion.isAvailable ? "Pause Account" : "Turn Online"}</span>
            </button>
          </div>

          {/* 2. Rate & Level Controls */}
          <div className="bg-white rounded-2xl p-4 border-2 border-ink shadow-brutal-xs space-y-3">
            <h3 className="text-sm font-display font-black text-ink flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-ink-muted" />
              <span>Commercials & Host Level</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Hourly Rate Input */}
              <div>
                <label className="block text-[11px] font-bold uppercase text-ink-muted mb-1">
                  Hourly Rate (₹)
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-xs font-bold text-ink-muted">
                      ₹
                    </span>
                    <input
                      type="number"
                      value={rateInput}
                      onChange={(e) => setRateInput(e.target.value)}
                      className="w-full pl-7 pr-3 py-2 rounded-xl bg-paper-deep border-2 border-ink text-xs font-bold text-ink focus:outline-none focus:bg-white"
                      min={199}
                      max={5000}
                    />
                  </div>
                </div>
              </div>

              {/* Host Level Dropdown */}
              <div>
                <label className="block text-[11px] font-bold uppercase text-ink-muted mb-1">
                  Host Level Badge
                </label>
                <select
                  value={levelInput}
                  onChange={(e) => setLevelInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-paper-deep border-2 border-ink text-xs font-bold text-ink focus:outline-none focus:bg-white"
                >
                  <option value="NEW">New Companion</option>
                  <option value="VERIFIED">Verified Companion</option>
                  <option value="TOP_RATED">Top Rated</option>
                  <option value="SUPER_HOST">Super Host</option>
                </select>
              </div>
            </div>

            <button
              onClick={handleSaveRate}
              disabled={loadingRate}
              className="w-full py-2 rounded-xl bg-ink text-white text-xs font-bold border-2 border-ink hover:bg-ink-soft transition-all shadow-brutal-xs disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              {loadingRate ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5 text-lime" />
              )}
              <span>Save Commercial Settings</span>
            </button>
          </div>

          {/* 3. Performance & Earnings Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-paper-deep border border-ink/20 text-center">
              <span className="text-[10px] font-bold text-ink-muted uppercase block">
                Rating
              </span>
              <div className="text-lg font-display font-black text-ink mt-0.5 flex items-center justify-center gap-1">
                <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                <span>{companion.ratingAverage}</span>
              </div>
              <span className="text-[10px] text-ink-soft">{companion.totalReviews} reviews</span>
            </div>

            <div className="p-3 rounded-xl bg-paper-deep border border-ink/20 text-center">
              <span className="text-[10px] font-bold text-ink-muted uppercase block">
                Meetups
              </span>
              <div className="text-lg font-display font-black text-ink mt-0.5">
                {companion.completedMeetups}
              </div>
              <span className="text-[10px] text-ink-soft">Completed</span>
            </div>

            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-center col-span-2 sm:col-span-1">
              <span className="text-[10px] font-bold text-emerald-800 uppercase block">
                Lifetime Earned
              </span>
              <div className="text-lg font-display font-black text-emerald-900 mt-0.5">
                ₹{companion.lifetimeEarnings.toLocaleString("en-IN")}
              </div>
              <span className="text-[10px] text-emerald-700">70% Companion Share</span>
            </div>
          </div>

          {/* 4. Bio & Languages */}
          <div className="bg-white rounded-2xl p-4 border-2 border-ink shadow-brutal-xs space-y-2.5">
            <div className="text-xs font-bold text-ink flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-ink-muted" />
              <span>Bio & Introduction</span>
            </div>
            <p className="text-xs text-ink-soft leading-relaxed italic bg-paper/60 p-3 rounded-xl border border-ink/10">
              &ldquo;{companion.bio}&rdquo;
            </p>

            <div className="pt-2 border-t border-ink/10 flex items-center justify-between text-xs">
              <span className="text-ink-muted">Spoken Languages:</span>
              <span className="font-bold text-ink">{companion.spokenLanguages.join(", ")}</span>
            </div>
          </div>

          {/* 5. Locality, Payout & Logistics */}
          <div className="bg-white rounded-2xl p-4 border-2 border-ink shadow-brutal-xs space-y-2 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-ink/10">
              <span className="text-ink-muted">City & Locality:</span>
              <span className="font-bold text-ink">
                {companion.city.name} · {companion.locality} ({companion.travelRadiusKm} km radius)
              </span>
            </div>

            <div className="flex items-center justify-between pb-2 border-b border-ink/10">
              <span className="text-ink-muted">Registered Phone:</span>
              <span className="font-bold font-mono text-ink">{companion.phone}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-ink-muted">Weekly Payout UPI ID:</span>
              <span className="font-bold font-mono text-ink bg-paper-deep px-2 py-0.5 rounded border border-ink/20">
                {companion.upiId}
              </span>
            </div>
          </div>

          {/* 6. Preferred Cafes */}
          <div className="p-3.5 rounded-xl bg-paper-deep border border-ink/20 space-y-1.5">
            <div className="text-xs font-bold text-ink flex items-center gap-1.5">
              <Coffee className="w-3.5 h-3.5 text-ink-muted" />
              <span>Preferred Public Meeting Cafes</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {companion.preferredVenues.map((v) => (
                <span
                  key={v}
                  className="text-[11px] font-semibold text-ink bg-white px-2 py-0.5 rounded-md border border-ink/20"
                >
                  {v}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Link to live profile */}
        <div className="p-4 border-t-2 border-ink/10 bg-paper/60 flex items-center justify-between">
          <span className="text-xs text-ink-muted">
            Profile active in {companion.city.name} catalog
          </span>
          <Link
            href={`/companion/${companion.id}`}
            target="_blank"
            className="px-4 py-2 rounded-xl bg-white border-2 border-ink text-xs font-bold text-ink hover:bg-paper-deep transition-all shadow-brutal-xs flex items-center gap-1.5"
          >
            <span>View Public Card on Meetzy</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
