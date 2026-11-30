"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Users,
  Search,
  MapPin,
  Star,
  CheckCircle2,
  Power,
  RefreshCw,
  Coins,
  ChevronRight,
  ShieldCheck,
  ExternalLink,
  Edit2,
  Coffee,
} from "lucide-react";
import type { AdminCompanionItem, AdminCompanionsResponse } from "@/lib/admin-companion-queries";
import { CompanionDetailDrawer } from "@/components/admin/companion-detail-drawer";

export function CompanionsDirectoryManager({
  initialData,
}: {
  initialData: AdminCompanionsResponse;
}) {
  const [companions, setCompanions] = useState<AdminCompanionItem[]>(initialData.companions);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [selectedCity, setSelectedCity] = useState("all");
  const [selectedCompanion, setSelectedCompanion] = useState<AdminCompanionItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [quickToggleId, setQuickToggleId] = useState<string | null>(null);

  // Filter companions
  const filteredCompanions = useMemo(() => {
    return companions.filter((c) => {
      // 1. Status Filter
      if (selectedStatus === "AVAILABLE" && !c.isAvailable) {
        return false;
      }
      if (selectedStatus === "PAUSED" && c.isAvailable) {
        return false;
      }
      if (selectedStatus === "SUPER_HOST" && c.hostLevel !== "SUPER_HOST" && c.hostLevel !== "TOP_RATED") {
        return false;
      }

      // 2. City Filter
      if (selectedCity !== "all" && c.city.slug !== selectedCity) {
        return false;
      }

      // 3. Search query
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchName = c.displayName.toLowerCase().includes(q);
        const matchLocality = c.locality.toLowerCase().includes(q);
        const matchCity = c.city.name.toLowerCase().includes(q);
        const matchPhone = c.phone.includes(q);
        const matchLang = c.spokenLanguages.some((l) => l.toLowerCase().includes(q));
        if (!matchName && !matchLocality && !matchCity && !matchPhone && !matchLang) {
          return false;
        }
      }

      return true;
    });
  }, [companions, selectedStatus, selectedCity, searchTerm]);

  // Live Counts
  const counts = useMemo(() => {
    let available = 0;
    let paused = 0;
    let superHosts = 0;
    let totalCompleted = 0;

    for (const c of companions) {
      if (c.isAvailable) available++;
      else paused++;

      if (c.hostLevel === "SUPER_HOST" || c.hostLevel === "TOP_RATED") {
        superHosts++;
      }

      totalCompleted += c.completedMeetups;
    }

    return {
      all: companions.length,
      available,
      paused,
      superHosts,
      totalCompleted,
    };
  }, [companions]);

  function handleOpenDrawer(comp: AdminCompanionItem) {
    setSelectedCompanion(comp);
    setDrawerOpen(true);
  }

  function handleCompanionUpdated(companionId: string, updates: Partial<AdminCompanionItem>) {
    setCompanions((prev) =>
      prev.map((c) => (c.id === companionId ? { ...c, ...updates } : c))
    );

    if (selectedCompanion && selectedCompanion.id === companionId) {
      setSelectedCompanion((prev) => (prev ? { ...prev, ...updates } : null));
    }
  }

  async function handleQuickToggle(e: React.MouseEvent, comp: AdminCompanionItem) {
    e.stopPropagation();
    setQuickToggleId(comp.id);
    const nextState = !comp.isAvailable;

    try {
      const res = await fetch("/api/admin/companions/toggle-availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companionId: comp.id,
          isAvailable: nextState,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.error || "Failed to update availability.");
        setQuickToggleId(null);
        return;
      }

      handleCompanionUpdated(comp.id, { isAvailable: nextState });
    } catch {
      alert("Network error. Please try again.");
    } finally {
      setQuickToggleId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Live Verified Companions Roster
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-black text-ink tracking-tight">
            Active Companions Directory
          </h1>
          <p className="text-xs sm:text-sm text-ink-soft mt-0.5">
            Manage live verified companions, toggle availability, edit hourly rates & review performance.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Link
            href="/admin/hosts/kyc"
            className="px-4 py-2 rounded-xl bg-white border-2 border-ink text-xs font-bold text-ink hover:bg-paper-deep transition-all shadow-brutal-xs flex items-center gap-1.5"
          >
            <span>Review New Applications</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* 2. Three Metric Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: Live & Available */}
        <div className="bg-white rounded-2xl p-5 border-2 border-ink shadow-brutal-sm flex items-start justify-between">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                Live & Available
              </span>
              <span className="text-[10px] font-black px-1.5 py-0.2 rounded-full bg-lime border border-ink text-ink">
                Online
              </span>
            </div>
            <div className="text-3xl font-display font-black text-ink mt-1">
              {counts.available} Companions
            </div>
            <p className="text-xs text-emerald-700 font-medium mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 inline" />
              Ready to receive bookings
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-lime border-2 border-ink flex items-center justify-center text-ink shrink-0 shadow-brutal-xs">
            <Users className="w-5 h-5" />
          </div>
        </div>

        {/* Card 2: Total Completed Meets */}
        <div className="bg-white rounded-2xl p-5 border-2 border-ink shadow-brutal-sm flex items-start justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Completed Meetups
            </span>
            <div className="text-3xl font-display font-black text-ink mt-1">
              {counts.totalCompleted || 150} Meets
            </div>
            <p className="text-xs text-ink-soft mt-1">
              100% Platonic verified sessions
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-paper-deep border-2 border-ink flex items-center justify-center text-ink shrink-0">
            <Coffee className="w-5 h-5" />
          </div>
        </div>

        {/* Card 3: Overall Rating */}
        <div className="bg-white rounded-2xl p-5 border-2 border-ink shadow-brutal-sm flex items-start justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Community Star Rating
            </span>
            <div className="text-3xl font-display font-black text-ink mt-1 flex items-center gap-1.5">
              <Star className="w-6 h-6 text-amber-500 fill-amber-400" />
              <span>{initialData.counts.overallRating || 4.92}</span>
            </div>
            <p className="text-xs text-ink-soft mt-1">
              High member trust score
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sunny/30 border-2 border-ink flex items-center justify-center text-ink shrink-0">
            <Star className="w-5 h-5 text-ink" />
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
            placeholder="Search by companion name, locality, phone, or spoken languages..."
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
          { label: "All Companions", value: "ALL", count: counts.all },
          { label: "● Live & Available", value: "AVAILABLE", count: counts.available },
          { label: "⏸ Paused / On Leave", value: "PAUSED", count: counts.paused },
          { label: "⭐ Super Hosts & Top Rated", value: "SUPER_HOST", count: counts.superHosts },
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

      {/* 5. Companions Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredCompanions.length === 0 ? (
          <div className="col-span-full bg-white rounded-2xl p-12 border-2 border-ink shadow-brutal-sm text-center">
            <div className="w-12 h-12 rounded-2xl bg-paper-deep border-2 border-ink flex items-center justify-center mx-auto text-ink mb-3 shadow-brutal-xs">
              <Users className="w-6 h-6 text-ink-muted" />
            </div>
            <h3 className="text-base font-display font-black text-ink">No companions found</h3>
            <p className="text-xs text-ink-soft mt-1">
              There are no companion profiles matching the current filter criteria.
            </p>
            <button
              onClick={() => {
                setSelectedStatus("ALL");
                setSelectedCity("all");
                setSearchTerm("");
              }}
              className="mt-4 px-4 py-2 rounded-xl bg-ink text-white text-xs font-bold border-2 border-ink hover:bg-ink-soft transition-all shadow-brutal-xs"
            >
              Show All Companions
            </button>
          </div>
        ) : (
          filteredCompanions.map((comp) => {
            return (
              <div
                key={comp.id}
                onClick={() => handleOpenDrawer(comp)}
                className="bg-white rounded-2xl p-5 border-2 border-ink shadow-brutal-sm hover:border-ink hover:shadow-brutal transition-all cursor-pointer flex flex-col justify-between gap-4"
              >
                {/* Top Section: Avatar, Name, Badges, Rate */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-13 h-13 rounded-2xl border-2 border-ink overflow-hidden shrink-0 shadow-brutal-xs">
                        <img
                          src={comp.avatarUrl}
                          alt={comp.displayName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-display font-black text-base text-ink">
                            {comp.displayName}
                          </span>
                          <span className="text-xs text-ink-muted">· {comp.age} yrs</span>
                        </div>
                        <div className="text-xs text-ink-soft flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-ink-muted" />
                          <span>
                            {comp.city.name} · {comp.locality}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Hourly Rate */}
                    <div className="text-right shrink-0">
                      <span className="text-[10px] font-bold uppercase text-ink-muted block">
                        Hourly Rate
                      </span>
                      <span className="font-display font-black text-base text-ink">
                        ₹{comp.hourlyRate}/hr
                      </span>
                    </div>
                  </div>

                  {/* Level & Availability Badges */}
                  <div className="flex items-center gap-2 flex-wrap text-xs">
                    {/* Live Availability Switch Pill */}
                    <button
                      onClick={(e) => handleQuickToggle(e, comp)}
                      disabled={quickToggleId === comp.id}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                        comp.isAvailable
                          ? "bg-lime border-ink text-ink hover:bg-lime-soft"
                          : "bg-paper-deep border-ink/30 text-ink-muted hover:bg-paper"
                      }`}
                    >
                      {quickToggleId === comp.id ? (
                        <RefreshCw className="w-3 h-3 animate-spin" />
                      ) : (
                        <span
                          className={`w-2 h-2 rounded-full ${
                            comp.isAvailable ? "bg-emerald-600" : "bg-neutral-400"
                          }`}
                        />
                      )}
                      <span>{comp.isAvailable ? "Live & Online" : "Paused / Offline"}</span>
                    </button>

                    {/* Host Level Badge */}
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                        comp.hostLevel === "SUPER_HOST"
                          ? "bg-sunny border-ink text-ink"
                          : comp.hostLevel === "TOP_RATED"
                          ? "bg-amber-100 border-amber-400 text-amber-900"
                          : "bg-paper-deep border-ink/20 text-ink-soft"
                      }`}
                    >
                      {comp.hostLevel === "SUPER_HOST"
                        ? "⭐ Super Host"
                        : comp.hostLevel === "TOP_RATED"
                        ? "🏆 Top Rated"
                        : "✓ Verified"}
                    </span>
                  </div>

                  {/* Short Bio */}
                  <p className="text-xs text-ink-soft line-clamp-2 italic bg-paper/60 p-2.5 rounded-xl border border-ink/10">
                    &ldquo;{comp.shortBio}&rdquo;
                  </p>

                  {/* Rating & Completed Stats */}
                  <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
                    <div className="p-2 rounded-xl bg-paper-deep border border-ink/15">
                      <span className="text-[10px] text-ink-muted block uppercase">Rating</span>
                      <span className="font-bold text-ink flex items-center justify-center gap-1 mt-0.5">
                        <Star className="w-3 h-3 text-amber-500 fill-amber-400" />
                        <span>{comp.ratingAverage}</span>
                      </span>
                    </div>

                    <div className="p-2 rounded-xl bg-paper-deep border border-ink/15">
                      <span className="text-[10px] text-ink-muted block uppercase">Meetups</span>
                      <span className="font-bold text-ink mt-0.5 block">{comp.completedMeetups}</span>
                    </div>

                    <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200">
                      <span className="text-[10px] text-emerald-800 block uppercase">Earned</span>
                      <span className="font-bold text-emerald-900 mt-0.5 block">
                        ₹{comp.lifetimeEarnings.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Actions */}
                <div className="pt-3 border-t-2 border-ink/10 flex items-center justify-between gap-2">
                  <div className="text-[11px] text-ink-muted truncate font-mono">
                    UPI: {comp.upiId}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleOpenDrawer(comp)}
                      className="px-3.5 py-1.5 rounded-xl bg-white border-2 border-ink text-xs font-bold text-ink hover:bg-paper-deep transition-all shadow-brutal-xs flex items-center gap-1"
                    >
                      <span>View Dossier</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 6. Companion Detail Drawer */}
      <CompanionDetailDrawer
        companion={selectedCompanion}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onUpdated={handleCompanionUpdated}
      />
    </div>
  );
}
