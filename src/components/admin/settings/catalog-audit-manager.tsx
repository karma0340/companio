"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardList, Loader2, MapPin, Plus, Sparkles } from "lucide-react";
import { StatusBadge } from "@/components/admin/shared/status-badge";
import type { SettingsConsoleData } from "@/lib/admin/catalog-users-queries";

export function CatalogAuditManager({ data }: { data: SettingsConsoleData }) {
  const router = useRouter();
  const [tab, setTab] = useState<"cities" | "activities" | "audit">("cities");
  const [cityName, setCityName] = useState("");
  const [cityState, setCityState] = useState("");
  const [actTitle, setActTitle] = useState("");
  const [actDuration, setActDuration] = useState(2);
  const [actDesc, setActDesc] = useState("");
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  async function createCity(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/catalog/cities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: cityName, state: cityState }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setBanner({ type: "err", msg: json.error || "Could not create city." });
        return;
      }
      setCityName("");
      setCityState("");
      setBanner({ type: "ok", msg: `City ${json.city.name} added.` });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function toggleCity(id: string, isActive: boolean) {
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/catalog/cities", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isActive }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setBanner({ type: "err", msg: json.error || "Could not update city." });
        return;
      }
      setBanner({ type: "ok", msg: `City ${json.city.name} updated.` });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function createActivity(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/catalog/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: actTitle,
          suggestedDuration: actDuration,
          description: actDesc,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setBanner({ type: "err", msg: json.error || "Could not add activity." });
        return;
      }
      setActTitle("");
      setActDesc("");
      setBanner({ type: "ok", msg: `Activity "${json.activity.title}" added.` });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col justify-between gap-3 rounded-xl sm:rounded-2xl border-2 border-[#141414] bg-white p-3.5 sm:p-5 shadow-[2.5px_2.5px_0_#141414] md:flex-row md:items-center">
        <div>
          <h1 className="font-display text-lg sm:text-2xl font-black text-[#141414]">
            Catalog & Admin Audit Log
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm font-medium text-[#5C5954]">
            Manage active city hubs, social activity categories, and inspect operator action logs.
          </p>
        </div>

        <div className="inline-flex w-full md:w-auto overflow-x-auto rounded-xl border-2 border-[#141414] bg-[#FFF8EE] p-1">
          <button
            type="button"
            onClick={() => setTab("cities")}
            className={`flex-1 md:flex-initial rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-black whitespace-nowrap ${
              tab === "cities" ? "bg-[#C6F432] text-[#141414] shadow-[1.5px_1.5px_0_#141414]" : "text-[#5C5954]"
            }`}
          >
            Cities ({data.cities.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("activities")}
            className={`flex-1 md:flex-initial rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-black whitespace-nowrap ${
              tab === "activities" ? "bg-[#FFD23F] text-[#141414] shadow-[1.5px_1.5px_0_#141414]" : "text-[#5C5954]"
            }`}
          >
            Activities ({data.activities.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("audit")}
            className={`flex-1 md:flex-initial rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-black whitespace-nowrap ${
              tab === "audit" ? "bg-[#141414] text-white" : "text-[#5C5954]"
            }`}
          >
            Audit ({data.auditLogs.length})
          </button>
        </div>
      </div>

      {banner && (
        <div
          className={`rounded-2xl border-2 border-[#141414] px-4 py-3 text-xs font-extrabold ${
            banner.type === "ok"
              ? "bg-[#C6F432] text-[#141414]"
              : "bg-[#FFE4E6] text-[#9F1239]"
          }`}
        >
          {banner.msg}
        </div>
      )}

      {tab === "cities" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={createCity}
            className="space-y-3 rounded-2xl border-2 border-[#141414] bg-white p-5 shadow-[3px_3px_0_#141414] lg:col-span-4"
          >
            <h3 className="flex items-center gap-1.5 font-display text-base font-black">
              <MapPin className="h-4 w-4" /> Add New City Hub
            </h3>
            <input
              type="text"
              required
              value={cityName}
              onChange={(e) => setCityName(e.target.value)}
              placeholder="City name (e.g. Pune)"
              className="w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-2 text-xs font-semibold"
            />
            <input
              type="text"
              value={cityState}
              onChange={(e) => setCityState(e.target.value)}
              placeholder="State (e.g. Maharashtra)"
              className="w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-2 text-xs font-semibold"
            />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-[#141414] bg-[#C6F432] px-4 py-2 text-xs font-black shadow-[2px_2px_0_#141414]"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              Create City Hub
            </button>
          </form>

          <div className="overflow-x-auto rounded-2xl border-2 border-[#141414] bg-white shadow-[3px_3px_0_#141414] lg:col-span-8">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b-2 border-[#141414] bg-[#FFF8EE] text-[11px] font-black uppercase tracking-wider text-[#5C5954]">
                  <th className="px-4 py-3">City / State</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3 text-right">Supply</th>
                  <th className="px-4 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141414]/15">
                {data.cities.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#141414]">{c.name}</div>
                      <div className="text-xs text-[#5C5954]">{c.state}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{c.slug}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                      {c.companionsCount} hosts | {c.bookingsCount} bkgs
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => toggleCity(c.id, !c.isActive)}
                        className={`rounded-xl border-2 border-[#141414] px-3 py-1 text-xs font-black ${
                          c.isActive ? "bg-[#C6F432]" : "bg-[#FFE4E6] text-[#9F1239]"
                        }`}
                      >
                        {c.isActive ? "Active (Pause)" : "Paused (Activate)"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "activities" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={createActivity}
            className="space-y-3 rounded-2xl border-2 border-[#141414] bg-white p-5 shadow-[3px_3px_0_#141414] lg:col-span-4"
          >
            <h3 className="flex items-center gap-1.5 font-display text-base font-black">
              <Sparkles className="h-4 w-4" /> Add Activity Category
            </h3>
            <input
              type="text"
              required
              value={actTitle}
              onChange={(e) => setActTitle(e.target.value)}
              placeholder="Title (e.g. Board Games & Chai)"
              className="w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-2 text-xs font-semibold"
            />
            <input
              type="number"
              min={1}
              max={8}
              value={actDuration}
              onChange={(e) => setActDuration(Number(e.target.value))}
              className="w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-2 font-mono text-xs font-bold"
            />
            <textarea
              rows={2}
              value={actDesc}
              onChange={(e) => setActDesc(e.target.value)}
              placeholder="Short description..."
              className="w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-2 text-xs font-semibold"
            />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-[#141414] bg-[#FFD23F] px-4 py-2 text-xs font-black shadow-[2px_2px_0_#141414]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Activity
            </button>
          </form>

          <div className="overflow-x-auto rounded-2xl border-2 border-[#141414] bg-white shadow-[3px_3px_0_#141414] lg:col-span-8">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b-2 border-[#141414] bg-[#FFF8EE] text-[11px] font-black uppercase tracking-wider text-[#5C5954]">
                  <th className="px-4 py-3">Activity</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3 text-right">Suggested Hours</th>
                  <th className="px-4 py-3 text-right">Bookings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141414]/15">
                {data.activities.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#141414]">{a.title}</div>
                      <div className="text-xs text-[#5C5954]">{a.description || "—"}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{a.slug}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">
                      {a.suggestedDuration}h
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">
                      {a.bookingsCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "audit" && (
        <div className="rounded-2xl border-2 border-[#141414] bg-white shadow-[3px_3px_0_#141414]">
          {data.auditLogs.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-12 text-center">
              <ClipboardList className="h-8 w-8 text-[#5C5954]" />
              <p className="font-display text-base font-black text-[#141414]">
                No Admin Audit Actions Yet
              </p>
              <p className="text-xs text-[#5C5954]">
                Every host update, payout release, booking override, or moderation action is logged here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b-2 border-[#141414] bg-[#FFF8EE] text-[11px] font-black uppercase tracking-wider text-[#5C5954]">
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="px-4 py-3">Operator</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Target</th>
                    <th className="px-4 py-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#141414]/15">
                  {data.auditLogs.map((l) => (
                    <tr key={l.id}>
                      <td className="px-4 py-3 font-mono text-xs text-[#5C5954]">
                        {new Date(l.createdAt).toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3 text-xs font-bold">{l.adminEmail}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status="ACTIVE" label={l.action} />
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {l.targetType}:{l.targetId.slice(-8)}
                      </td>
                      <td className="max-w-xs truncate px-4 py-3 font-mono text-[11px] text-[#5C5954]">
                        {l.details ? JSON.stringify(l.details) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
