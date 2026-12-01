"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  Power,
  Search,
  SlidersHorizontal,
  UserCheck,
  XCircle,
} from "lucide-react";
import { StatCard } from "@/components/admin/shared/stat-card";
import { StatusBadge } from "@/components/admin/shared/status-badge";
import { HostAvatar } from "@/components/ui/host-avatar";
import { HostDetailDrawer } from "@/components/admin/hosts/host-detail-drawer";
import { isCustomHostPhoto } from "@/lib/avatar";
import type {
  AdminHostApplicationRow,
  AdminHostRow,
  HostsConsoleData,
} from "@/lib/admin/hosts-queries";

export function HostsManager({ data }: { data: HostsConsoleData }) {
  const router = useRouter();
  const [hosts, setHosts] = useState<AdminHostRow[]>(data.hosts);
  const [applications, setApplications] = useState<AdminHostApplicationRow[]>(data.applications);
  const [tab, setTab] = useState<"hosts" | "applications">("hosts");
  const [search, setSearch] = useState("");
  const [segment, setSegment] = useState<"all" | "genuine" | "seeded">("all");
  const [cityFilter, setCityFilter] = useState<string>("all");
  const [selectedHostId, setSelectedHostId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [processingAppId, setProcessingAppId] = useState<string | null>(null);
  const [appBanner, setAppBanner] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  useEffect(() => {
    setHosts(data.hosts);
  }, [data.hosts]);

  useEffect(() => {
    setApplications(data.applications);
  }, [data.applications]);

  const selectedHost = useMemo(
    () => hosts.find((h) => h.id === selectedHostId) || null,
    [hosts, selectedHostId]
  );

  const filteredHosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return hosts.filter((h) => {
      if (segment === "genuine" && h.isSeeded) return false;
      if (segment === "seeded" && !h.isSeeded) return false;
      if (cityFilter !== "all" && h.cityId !== cityFilter) return false;
      if (!q) return true;
      return (
        h.displayName.toLowerCase().includes(q) ||
        h.cityName.toLowerCase().includes(q) ||
        (h.phone || "").toLowerCase().includes(q) ||
        (h.upiId || "").toLowerCase().includes(q) ||
        (h.locality || "").toLowerCase().includes(q)
      );
    });
  }, [hosts, search, segment, cityFilter]);

  const genuineCount = hosts.filter((h) => !h.isSeeded).length;
  const openCount = hosts.filter((h) => h.isAvailable && !h.isSuspended).length;
  const onlineNowCount = hosts.filter((h) => h.isOnlineNow).length;
  const pendingApps = applications.filter((a) =>
    ["SUBMITTED", "FEE_PAID", "UNDER_REVIEW"].includes(a.screeningStatus)
  );

  async function toggleHostAvailability(host: AdminHostRow) {
    const nextVal = !host.isAvailable;
    setTogglingId(host.id);
    try {
      const res = await fetch(`/api/admin/hosts/${host.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isAvailable: nextVal }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setHosts((prev) =>
          prev.map((item) => (item.id === host.id ? { ...item, isAvailable: nextVal } : item))
        );
        router.refresh();
      }
    } finally {
      setTogglingId(null);
    }
  }

  async function handleApplicationDecision(
    app: AdminHostApplicationRow,
    decision: "APPROVE" | "REJECT"
  ) {
    setProcessingAppId(app.id);
    setAppBanner(null);
    try {
      const res = await fetch(`/api/admin/hosts/applications/${app.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, hourlyRate: app.hourlyRate }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setAppBanner({ type: "err", msg: json.error || "Action failed." });
        return;
      }
      setApplications((prev) =>
        prev.map((a) =>
          a.id === app.id
            ? { ...a, screeningStatus: decision === "APPROVE" ? "APPROVED" : "REJECTED" }
            : a
        )
      );
      setAppBanner({
        type: "ok",
        msg:
          decision === "APPROVE"
            ? `${app.fullName} approved and published live.`
            : `${app.fullName} marked as rejected.`,
      });
      router.refresh();
    } catch {
      setAppBanner({ type: "err", msg: "Network error while processing application." });
    } finally {
      setProcessingAppId(null);
    }
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 rounded-xl sm:rounded-2xl border-2 border-[#141414] bg-white p-3.5 sm:p-5 shadow-[2.5px_2.5px_0_#141414] md:flex-row md:items-center">
        <div>
          <h1 className="font-display text-lg sm:text-2xl font-black text-[#141414]">
            Hosts
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm font-medium text-[#5C5954]">
            Edit host profiles, hourly rates, UPI IDs, and review new applications.
          </p>
        </div>

        <div className="inline-flex w-full sm:w-auto rounded-xl border-2 border-[#141414] bg-[#FFF8EE] p-1">
          <button
            type="button"
            onClick={() => setTab("hosts")}
            className={`flex-1 sm:flex-initial rounded-lg px-3 py-1.5 text-xs font-black transition-colors whitespace-nowrap ${
              tab === "hosts" ? "bg-[#C6F432] text-[#141414] shadow-[1.5px_1.5px_0_#141414]" : "text-[#5C5954]"
            }`}
          >
            All Hosts ({hosts.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("applications")}
            className={`flex-1 sm:flex-initial rounded-lg px-3 py-1.5 text-xs font-black transition-colors whitespace-nowrap ${
              tab === "applications"
                ? "bg-[#FFD23F] text-[#141414] shadow-[1.5px_1.5px_0_#141414]"
                : "text-[#5C5954]"
            }`}
          >
            New Requests ({pendingApps.length})
          </button>
        </div>
      </div>

      {/* KPI Strip: 2-column mobile, 4-column laptop/desktop */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="All Hosts" value={hosts.length} surface="white" />
        <StatCard
          label="Real Hosts"
          value={genuineCount}
          sublabel={`${hosts.length - genuineCount} demo`}
          surface="lime"
        />
        <StatCard
          label="Open for Bookings"
          value={openCount}
          sublabel="Currently accepting meetups"
          badgeText="BOOKABLE"
          badgeTone="green"
        />
        <StatCard
          label="Online Now"
          value={onlineNowCount}
          sublabel="Active in last 15 min"
          badgeText={onlineNowCount > 0 ? "LIVE" : "REAL-TIME"}
          badgeTone={onlineNowCount > 0 ? "green" : "neutral"}
          surface="sunny"
        />
      </div>

      {tab === "hosts" ? (
        <div className="rounded-xl sm:rounded-2xl border-2 border-[#141414] bg-white shadow-[2.5px_2.5px_0_#141414]">
          {/* Filter Controls */}
          <div className="flex flex-col gap-2.5 sm:gap-3 border-b-2 border-[#141414] p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 lg:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C5954]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, city, phone, UPI ID..."
                className="w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] py-2 pl-9 pr-3 text-xs font-semibold text-[#141414] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 rounded-xl border-2 border-[#141414] bg-[#FFF8EE] p-1">
                {(["all", "genuine", "seeded"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSegment(s)}
                    className={`rounded-lg px-2.5 py-1 text-[10px] sm:text-[11px] font-black uppercase ${
                      segment === s ? "bg-[#141414] text-white" : "text-[#5C5954]"
                    }`}
                  >
                    {s === "all" ? "All" : s === "genuine" ? "Real" : "Demo"}
                  </button>
                ))}
              </div>

              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-2.5 sm:px-3 py-1.5 text-xs font-bold text-[#141414] focus:outline-none"
              >
                <option value="all">All Cities</option>
                {data.cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Mobile Card Stack (< md) */}
          <div className="divide-y divide-[#141414]/15 md:hidden">
            {filteredHosts.length === 0 ? (
              <div className="px-4 py-10 text-center text-xs font-semibold text-[#5C5954]">
                No hosts match your current filter.
              </div>
            ) : (
              filteredHosts.map((h) => {
                const hasCustomPic = isCustomHostPhoto(h.avatarUrl);
                return (
                  <div key={h.id} className="p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl border-2 border-[#141414]">
                          <HostAvatar
                            name={h.displayName}
                            avatarUrl={h.avatarUrl}
                            gender={h.gender}
                            size="sm"
                            sizes="40px"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-sm text-[#141414] truncate">
                              {h.displayName}
                            </span>
                            {h.isOnlineNow && (
                              <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" title="Online now" />
                            )}
                            {h.isSeeded && (
                              <span className="rounded border border-[#141414] bg-[#E0E7FF] px-1 py-0.5 text-[9px] font-black uppercase shrink-0">
                                Demo
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#5C5954] truncate">
                            {h.cityName} {h.locality ? `· ${h.locality}` : ""}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-mono text-sm font-black tabular-nums text-[#141414]">
                          ₹{h.hourlyRate}/hr
                        </div>
                        <div className="text-[10px] font-semibold text-[#5C5954]">
                          {h.realBookingsCount} bkgs
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge
                          status={h.isAvailable ? "ACTIVE" : "PAUSED"}
                          label={h.isAvailable ? "Open" : "Paused"}
                        />
                        <StatusBadge
                          status={h.photoVerified ? "APPROVED" : "PENDING"}
                          label={h.photoVerified ? "Verified" : "Unverified"}
                        />
                        {!hasCustomPic && (
                          <span className="text-[10px] font-bold text-[#5C5954]">Letter Icon</span>
                        )}
                        {h.isSuspended && <StatusBadge status="FAILED" label="Blocked" />}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={togglingId === h.id}
                          onClick={() => toggleHostAvailability(h)}
                          className="inline-flex items-center gap-1 rounded-xl border-2 border-[#141414] bg-white px-2 py-1 text-[11px] font-bold text-[#141414]"
                          title={h.isAvailable ? "Pause bookings" : "Open bookings"}
                        >
                          {togglingId === h.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Power className="h-3 w-3" />
                          )}
                          {h.isAvailable ? "Pause" : "Open"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedHostId(h.id)}
                          className="inline-flex items-center gap-1 rounded-xl border-2 border-[#141414] bg-[#C6F432] px-2.5 py-1 text-[11px] font-extrabold text-[#141414]"
                        >
                          <SlidersHorizontal className="h-3 w-3" />
                          Manage
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-mono text-[#5C5954] bg-[#FFF8EE] rounded-lg px-2.5 py-1.5 border border-[#141414]/15">
                      <span className="truncate mr-2">{h.upiId || "No UPI"}</span>
                      <span className="font-bold text-[#141414] shrink-0">
                        Wallet: ₹{Math.round(h.walletBalance).toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Table (md+) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b-2 border-[#141414] bg-[#FFF8EE] text-[11px] font-black uppercase tracking-wider text-[#5C5954]">
                  <th className="px-4 py-3">Host</th>
                  <th className="px-4 py-3">City / Area</th>
                  <th className="px-4 py-3 text-right">Rate</th>
                  <th className="px-4 py-3">UPI & Wallet</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141414]/15">
                {filteredHosts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-xs font-semibold text-[#5C5954]">
                      No hosts match your current filter.
                    </td>
                  </tr>
                ) : (
                  filteredHosts.map((h) => {
                    const hasCustomPic = isCustomHostPhoto(h.avatarUrl);
                    return (
                      <tr key={h.id} className="hover:bg-[#FFF8EE]/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl border-2 border-[#141414]">
                              <HostAvatar
                                name={h.displayName}
                                avatarUrl={h.avatarUrl}
                                gender={h.gender}
                                size="sm"
                                sizes="40px"
                              />
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5 font-bold text-[#141414]">
                                <span>{h.displayName}</span>
                                {h.isOnlineNow && (
                                  <span
                                    className="inline-flex items-center gap-1 rounded-full bg-emerald-100 border border-emerald-400 px-1.5 py-0.5 text-[9px] font-black text-emerald-800"
                                  >
                                    ONLINE
                                  </span>
                                )}
                                {h.isSeeded && (
                                  <span className="rounded border border-[#141414] bg-[#E0E7FF] px-1.5 py-0.5 text-[10px] font-black uppercase">
                                    Demo
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-[#5C5954]">
                                {h.phone || h.email || "No contact"} | {h.hostLevel}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-[#141414]">{h.cityName}</div>
                          <div className="text-xs text-[#5C5954]">{h.locality || "Area unset"}</div>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[#141414]">
                          ₹{h.hourlyRate}/hr
                          <div className="text-[11px] font-normal text-[#5C5954]">
                            {h.realBookingsCount} bkgs
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-mono text-xs font-semibold text-[#141414]">
                            {h.upiId || "Not set"}
                          </div>
                          <div className="text-xs tabular-nums text-[#5C5954]">
                            Wallet: ₹{Math.round(h.walletBalance).toLocaleString("en-IN")}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col items-start gap-1">
                            <StatusBadge
                              status={h.isAvailable ? "ACTIVE" : "PAUSED"}
                              label={h.isAvailable ? "Open" : "Paused"}
                            />
                            <div className="flex items-center gap-1">
                              <StatusBadge
                                status={h.photoVerified ? "APPROVED" : "PENDING"}
                                label={h.photoVerified ? "Verified" : "Unverified"}
                              />
                              <span className="text-[10px] font-semibold text-[#5C5954]">
                                {hasCustomPic ? "Photo" : "Letter"}
                              </span>
                            </div>
                            {h.isSuspended && <StatusBadge status="FAILED" label="Blocked" />}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={togglingId === h.id}
                              onClick={() => toggleHostAvailability(h)}
                              className="inline-flex items-center gap-1 rounded-xl border-2 border-[#141414] bg-white px-2.5 py-1.5 text-xs font-bold text-[#141414] hover:bg-[#FFF8EE]"
                            >
                              {togglingId === h.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Power className="h-3.5 w-3.5" />
                              )}
                              {h.isAvailable ? "Pause" : "Open"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedHostId(h.id)}
                              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#141414] bg-[#C6F432] px-3 py-1.5 text-xs font-extrabold text-[#141414] shadow-[1.5px_1.5px_0_#141414]"
                            >
                              <SlidersHorizontal className="h-3.5 w-3.5" />
                              Manage
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {appBanner && (
            <div
              className={`rounded-2xl border-2 border-[#141414] px-4 py-3 text-xs font-extrabold ${
                appBanner.type === "ok"
                  ? "bg-[#C6F432] text-[#141414]"
                  : "bg-[#FFE4E6] text-[#9F1239]"
              }`}
            >
              {appBanner.msg}
            </div>
          )}

          {applications.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-[#141414] bg-white p-10 text-center shadow-[2.5px_2.5px_0_#141414]">
              <UserCheck className="h-8 w-8 text-[#5C5954]" />
              <h3 className="font-display text-base font-black text-[#141414]">
                No Host Requests Yet
              </h3>
              <p className="text-xs text-[#5C5954]">
                New host signups will show up here for review.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {applications.map((app) => {
                const isPending = ["SUBMITTED", "FEE_PAID", "UNDER_REVIEW"].includes(
                  app.screeningStatus
                );
                const busy = processingAppId === app.id;
                return (
                  <div
                    key={app.id}
                    className="flex flex-col justify-between rounded-2xl border-2 border-[#141414] bg-white p-4 sm:p-5 shadow-[2.5px_2.5px_0_#141414]"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-display text-base sm:text-lg font-black text-[#141414] truncate">
                            {app.fullName}
                          </h3>
                          <p className="font-mono text-xs font-semibold text-[#5C5954] truncate">
                            {app.phone} | {app.city}
                            {app.locality ? ` (${app.locality})` : ""}
                          </p>
                        </div>
                        <StatusBadge status={app.screeningStatus} />
                      </div>

                      <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#141414] bg-[#FFF8EE] p-3 text-xs">
                        <div>
                          <span className="font-semibold text-[#5C5954]">Rate:</span>{" "}
                          <strong className="font-mono">₹{app.hourlyRate}</strong>
                        </div>
                        <div>
                          <span className="font-semibold text-[#5C5954]">Plan:</span>{" "}
                          <strong>{app.packTier}</strong>
                        </div>
                        <div className="truncate">
                          <span className="font-semibold text-[#5C5954]">UPI:</span>{" "}
                          <strong className="font-mono">{app.upiId || "Not set"}</strong>
                        </div>
                        <div>
                          <span className="font-semibold text-[#5C5954]">Fee:</span>{" "}
                          <strong>
                            {app.applicationFeePaid
                              ? `Paid (₹${app.totalAmountPaid})`
                              : "Unpaid"}
                          </strong>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 text-xs">
                        {app.aadhaarDocUrl && (
                          <a
                            href={app.aadhaarDocUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#141414] bg-white px-2.5 py-1 font-bold hover:bg-[#FFD23F]"
                          >
                            Aadhaar Front <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {app.panDocUrl && (
                          <a
                            href={app.panDocUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#141414] bg-white px-2.5 py-1 font-bold hover:bg-[#FFD23F]"
                          >
                            PAN Doc <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {app.selfieVideoUrl && (
                          <a
                            href={app.selfieVideoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#141414] bg-white px-2.5 py-1 font-bold hover:bg-[#FFD23F]"
                          >
                            Selfie Video <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#141414]/15 pt-3">
                      <span className="text-[11px] font-semibold text-[#5C5954]">
                        Applied{" "}
                        {new Date(app.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>

                      {isPending && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleApplicationDecision(app, "REJECT")}
                            className="inline-flex items-center gap-1 rounded-xl border-2 border-[#141414] bg-[#FFE4E6] px-3 py-1.5 text-xs font-extrabold text-[#9F1239] disabled:opacity-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleApplicationDecision(app, "APPROVE")}
                            className="inline-flex items-center gap-1 rounded-xl border-2 border-[#141414] bg-[#C6F432] px-3.5 py-1.5 text-xs font-black text-[#141414] shadow-[2px_2px_0_#141414] disabled:opacity-50"
                          >
                            {busy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            )}
                            Approve
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <HostDetailDrawer
        host={selectedHost}
        cities={data.cities}
        onClose={() => setSelectedHostId(null)}
        onHostUpdated={(updated) => {
          setHosts((prev) =>
            prev.map((h) => (h.id === updated.id ? { ...h, ...updated } : h))
          );
          router.refresh();
        }}
      />
    </div>
  );
}
