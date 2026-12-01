"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardList, Edit3, Loader2, MapPin, Plus, Sparkles, Trash2 } from "lucide-react";
import { StatusBadge } from "@/components/admin/shared/status-badge";
import type { AdminActivityRow, AdminCityRow, SettingsConsoleData } from "@/lib/admin/catalog-users-queries";

export function CatalogAuditManager({ data }: { data: SettingsConsoleData }) {
  const router = useRouter();
  const [cities, setCities] = useState<AdminCityRow[]>(data.cities);
  const [activities, setActivities] = useState<AdminActivityRow[]>(data.activities);
  const [tab, setTab] = useState<"cities" | "activities" | "audit">("cities");
  const [editingActivityId, setEditingActivityId] = useState<string | null>(null);
  const [actTitle, setActTitle] = useState("");
  const [actDuration, setActDuration] = useState(2);
  const [actDesc, setActDesc] = useState("");
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  useEffect(() => {
    setCities(data.cities);
    setActivities(data.activities);
  }, [data]);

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
      setCities((prev) => prev.map((c) => (c.id === id ? { ...c, isActive } : c)));
      setBanner({ type: "ok", msg: `City ${json.city.name} updated.` });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  function startEditActivity(a: AdminActivityRow) {
    setEditingActivityId(a.id);
    setActTitle(a.title);
    setActDuration(a.suggestedDuration);
    setActDesc(a.description || "");
    setBanner(null);
  }

  function resetActivityForm() {
    setEditingActivityId(null);
    setActTitle("");
    setActDuration(2);
    setActDesc("");
  }

  async function submitActivity(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setBanner(null);
    try {
      if (editingActivityId) {
        const res = await fetch("/api/admin/catalog/activities", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingActivityId,
            title: actTitle,
            suggestedDuration: actDuration,
            description: actDesc,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          setBanner({ type: "err", msg: json.error || "Could not update activity." });
          return;
        }
        setActivities((prev) =>
          prev.map((a) =>
            a.id === editingActivityId
              ? {
                  ...a,
                  title: json.activity.title,
                  suggestedDuration: json.activity.suggestedDuration,
                  description: json.activity.description,
                }
              : a
          )
        );
        resetActivityForm();
        setBanner({ type: "ok", msg: `Activity "${json.activity.title}" updated.` });
        router.refresh();
      } else {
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
        setActivities((prev) => [
          ...prev,
          {
            id: json.activity.id,
            title: json.activity.title,
            slug: json.activity.slug,
            description: json.activity.description,
            suggestedDuration: json.activity.suggestedDuration,
            icon: json.activity.icon,
            bookingsCount: 0,
          },
        ]);
        resetActivityForm();
        setBanner({ type: "ok", msg: `Activity "${json.activity.title}" added.` });
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function deleteActivity(a: AdminActivityRow) {
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/catalog/activities?id=${encodeURIComponent(a.id)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setBanner({ type: "err", msg: json.error || "Could not delete activity." });
        return;
      }
      setActivities((prev) => prev.filter((item) => item.id !== a.id));
      if (editingActivityId === a.id) resetActivityForm();
      setBanner({ type: "ok", msg: `Activity "${a.title}" deleted.` });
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
            Settings & Logs
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm font-medium text-[#5C5954]">
            View cities, manage activities, and check admin logs.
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
            Cities ({cities.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("activities")}
            className={`flex-1 md:flex-initial rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-black whitespace-nowrap ${
              tab === "activities" ? "bg-[#FFD23F] text-[#141414] shadow-[1.5px_1.5px_0_#141414]" : "text-[#5C5954]"
            }`}
          >
            Activities ({activities.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("audit")}
            className={`flex-1 md:flex-initial rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-black whitespace-nowrap ${
              tab === "audit" ? "bg-[#141414] text-white" : "text-[#5C5954]"
            }`}
          >
            Logs ({data.auditLogs.length})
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
        <div className="space-y-4">
          <div className="rounded-xl sm:rounded-2xl border-2 border-[#141414] bg-[#FFF8EE] px-4 py-3 text-xs font-semibold text-[#141414] flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0" />
            <span>
              Cities are added automatically when users detect or enter their city.
            </span>
          </div>

          <div className="rounded-xl sm:rounded-2xl border-2 border-[#141414] bg-white shadow-[2.5px_2.5px_0_#141414] overflow-hidden">
            {/* Mobile Cards (< md) */}
            <div className="divide-y divide-[#141414]/15 md:hidden">
              {cities.map((c) => (
                <div key={c.id} className="p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[#141414] truncate">{c.name}</div>
                    <div className="text-[11px] text-[#5C5954]">
                      {c.state} · <span className="font-mono">{c.companionsCount} hosts | {c.bookingsCount} bkgs</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => toggleCity(c.id, !c.isActive)}
                    className={`rounded-xl border-2 border-[#141414] px-2.5 py-1 text-[11px] font-black shrink-0 ${
                      c.isActive ? "bg-[#C6F432]" : "bg-[#FFE4E6] text-[#9F1239]"
                    }`}
                  >
                    {c.isActive ? "Active" : "Paused"}
                  </button>
                </div>
              ))}
            </div>

            {/* Desktop Table (md+) */}
            <div className="hidden md:block overflow-x-auto">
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
                  {cities.map((c) => (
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
        </div>
      )}

      {tab === "activities" && (
        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
          <form
            onSubmit={submitActivity}
            className="space-y-3 rounded-xl sm:rounded-2xl border-2 border-[#141414] bg-white p-4 sm:p-5 shadow-[2.5px_2.5px_0_#141414] lg:col-span-4 self-start"
          >
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 font-display text-base font-black">
                <Sparkles className="h-4 w-4" />
                {editingActivityId ? "Edit Activity" : "Add Activity"}
              </h3>
              {editingActivityId && (
                <button
                  type="button"
                  onClick={resetActivityForm}
                  className="text-xs font-bold underline text-[#5C5954]"
                >
                  Cancel
                </button>
              )}
            </div>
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
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              {editingActivityId ? "Save Activity" : "Add Activity"}
            </button>
          </form>

          <div className="rounded-xl sm:rounded-2xl border-2 border-[#141414] bg-white shadow-[2.5px_2.5px_0_#141414] lg:col-span-8 overflow-hidden">
            {/* Mobile Cards (< md) */}
            <div className="divide-y divide-[#141414]/15 md:hidden">
              {activities.map((a) => (
                <div key={a.id} className="p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm text-[#141414]">{a.title}</div>
                      <div className="text-[11px] text-[#5C5954]">
                        {a.suggestedDuration}h · {a.bookingsCount} bkgs
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditActivity(a)}
                        className="rounded-lg border border-[#141414] bg-[#FFF8EE] p-1.5"
                        aria-label="Edit activity"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      {a.bookingsCount === 0 && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => deleteActivity(a)}
                          className="rounded-lg border border-[#141414] bg-[#FFE4E6] p-1.5 text-[#9F1239]"
                          aria-label="Delete activity"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  {a.description && <p className="text-xs text-[#5C5954]">{a.description}</p>}
                </div>
              ))}
            </div>

            {/* Desktop Table (md+) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b-2 border-[#141414] bg-[#FFF8EE] text-[11px] font-black uppercase tracking-wider text-[#5C5954]">
                    <th className="px-4 py-3">Activity</th>
                    <th className="px-4 py-3 text-right">Hours</th>
                    <th className="px-4 py-3 text-right">Bookings</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#141414]/15">
                  {activities.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-3">
                        <div className="font-bold text-[#141414]">{a.title}</div>
                        <div className="text-xs text-[#5C5954]">{a.description || "—"}</div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">
                        {a.suggestedDuration}h
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">
                        {a.bookingsCount}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEditActivity(a)}
                            className="inline-flex items-center gap-1 rounded-lg border-2 border-[#141414] bg-[#FFF8EE] px-2.5 py-1 text-xs font-bold hover:bg-[#FFD23F]"
                          >
                            <Edit3 className="h-3 w-3" /> Edit
                          </button>
                          {a.bookingsCount === 0 && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => deleteActivity(a)}
                              className="inline-flex items-center gap-1 rounded-lg border-2 border-[#141414] bg-[#FFE4E6] px-2 py-1 text-xs font-bold text-[#9F1239]"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "audit" && (
        <div className="rounded-xl sm:rounded-2xl border-2 border-[#141414] bg-white shadow-[2.5px_2.5px_0_#141414] overflow-hidden">
          {data.auditLogs.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-12 text-center">
              <ClipboardList className="h-8 w-8 text-[#5C5954]" />
              <p className="font-display text-base font-black text-[#141414]">
                No Admin Logs Yet
              </p>
              <p className="text-xs text-[#5C5954]">
                Changes made inside the admin panel are recorded here.
              </p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-[#141414]/15 md:hidden">
                {data.auditLogs.map((l) => (
                  <div key={l.id} className="p-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge status="ACTIVE" label={l.action} />
                      <span className="font-mono text-[10px] text-[#5C5954]">
                        {new Date(l.createdAt).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="text-xs font-bold">{l.adminEmail}</div>
                    <div className="font-mono text-[11px] text-[#5C5954] break-all">
                      {l.targetType}:{l.targetId.slice(-8)}{" "}
                      {l.details ? `— ${JSON.stringify(l.details)}` : ""}
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b-2 border-[#141414] bg-[#FFF8EE] text-[11px] font-black uppercase tracking-wider text-[#5C5954]">
                      <th className="px-4 py-3">Time</th>
                      <th className="px-4 py-3">Admin</th>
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
            </>
          )}
        </div>
      )}
    </div>
  );
}
