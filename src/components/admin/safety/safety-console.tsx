"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageSquareText,
  ShieldCheck,
  Star,
  Trash2,
} from "lucide-react";
import { StatCard } from "@/components/admin/shared/stat-card";
import { StatusBadge } from "@/components/admin/shared/status-badge";
import type { SafetyConsoleData } from "@/lib/admin/safety-queries";

export function SafetyConsole({ data }: { data: SafetyConsoleData }) {
  const router = useRouter();
  const [alerts, setAlerts] = useState(data.alerts);
  const [tickets, setTickets] = useState(data.tickets);
  const [reviews, setReviews] = useState(data.reviews);
  const [tab, setTab] = useState<"alerts" | "tickets" | "reviews">("alerts");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  useEffect(() => {
    setAlerts(data.alerts);
    setTickets(data.tickets);
    setReviews(data.reviews);
  }, [data]);

  const activeAlertsCount = alerts.filter(
    (a) => a.status === "ACTIVE" || a.status === "INVESTIGATING"
  ).length;
  const openTicketsCount = tickets.filter((t) => t.status !== "RESOLVED").length;

  async function updateAlert(id: string, status: "INVESTIGATING" | "RESOLVED" | "FALSE_ALARM") {
    setBusyId(id + status);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/safety/alerts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setBanner({ type: "err", msg: json.error || "Could not update alert." });
        return;
      }
      setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
      setBanner({ type: "ok", msg: `SOS alert updated to ${status}.` });
      router.refresh();
    } catch {
      setBanner({ type: "err", msg: "Network error updating alert." });
    } finally {
      setBusyId(null);
    }
  }

  async function updateTicket(id: string, status: "OPEN" | "IN_PROGRESS" | "RESOLVED") {
    setBusyId(id + status);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/safety/tickets/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setBanner({ type: "err", msg: json.error || "Could not update ticket." });
        return;
      }
      setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
      setBanner({ type: "ok", msg: `Ticket updated to ${status}.` });
      router.refresh();
    } catch {
      setBanner({ type: "err", msg: "Network error updating ticket." });
    } finally {
      setBusyId(null);
    }
  }

  async function deleteReview(id: string) {
    setBusyId(id + "delete");
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/safety/reviews/${id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setBanner({ type: "err", msg: json.error || "Could not delete review." });
        return;
      }
      setReviews((prev) => prev.filter((r) => r.id !== id));
      setBanner({
        type: "ok",
        msg: "Review removed and host rating updated.",
      });
      router.refresh();
    } catch {
      setBanner({ type: "err", msg: "Network error removing review." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col justify-between gap-3 rounded-xl sm:rounded-2xl border-2 border-[#141414] bg-white p-3.5 sm:p-5 shadow-[2.5px_2.5px_0_#141414] md:flex-row md:items-center">
        <div>
          <h1 className="font-display text-lg sm:text-2xl font-black text-[#141414]">
            Safety & Help
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm font-medium text-[#5C5954]">
            Check SOS alerts, reply to help tickets, and review feedback.
          </p>
        </div>

        <div className="inline-flex w-full md:w-auto overflow-x-auto rounded-xl border-2 border-[#141414] bg-[#FFF8EE] p-1">
          <button
            type="button"
            onClick={() => setTab("alerts")}
            className={`flex-1 md:flex-initial rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-black whitespace-nowrap ${
              tab === "alerts" ? "bg-[#FFE4E6] text-[#9F1239] shadow-[1.5px_1.5px_0_#141414]" : "text-[#5C5954]"
            }`}
          >
            SOS ({activeAlertsCount})
          </button>
          <button
            type="button"
            onClick={() => setTab("tickets")}
            className={`flex-1 md:flex-initial rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-black whitespace-nowrap ${
              tab === "tickets" ? "bg-[#FFD23F] text-[#141414] shadow-[1.5px_1.5px_0_#141414]" : "text-[#5C5954]"
            }`}
          >
            Tickets ({openTicketsCount})
          </button>
          <button
            type="button"
            onClick={() => setTab("reviews")}
            className={`flex-1 md:flex-initial rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-black whitespace-nowrap ${
              tab === "reviews" ? "bg-[#C6F432] text-[#141414] shadow-[1.5px_1.5px_0_#141414]" : "text-[#5C5954]"
            }`}
          >
            Reviews ({reviews.length})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard
          label="Active SOS"
          value={activeAlertsCount}
          badgeText={activeAlertsCount > 0 ? "URGENT" : "SAFE"}
          badgeTone={activeAlertsCount > 0 ? "rose" : "green"}
          surface={activeAlertsCount > 0 ? "sunny" : "lime"}
        />
        <StatCard
          label="Open Tickets"
          value={openTicketsCount}
          sublabel={`${tickets.length} total`}
        />
        <StatCard label="All Reviews" value={reviews.length} />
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

      {tab === "alerts" && (
        <div className="rounded-2xl border-2 border-[#141414] bg-white shadow-[3px_3px_0_#141414]">
          {alerts.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-12 text-center">
              <ShieldCheck className="h-8 w-8 text-[#16A34A]" />
              <p className="font-display text-base font-black text-[#141414]">No SOS Alerts Triggered</p>
              <p className="text-xs text-[#5C5954]">Emergency alerts from live meetups appear here immediately.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#141414]/15">
              {alerts.map((a) => (
                <div key={a.id} className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-[#E11D48]" />
                      <span className="font-mono text-xs font-black text-[#141414]">
                        {a.bookingNumber}
                      </span>
                      <StatusBadge status={a.status} />
                    </div>
                    <div className="text-sm font-bold text-[#141414]">
                      Triggered by {a.triggeredByName}{" "}
                      {a.triggeredByPhone ? `(${a.triggeredByPhone})` : ""}
                    </div>
                    <div className="text-xs text-[#5C5954]">
                      Venue: {a.venueName}, {a.cityName} |{" "}
                      {new Date(a.createdAt).toLocaleString("en-IN")}
                    </div>
                    {a.latitude !== null && a.longitude !== null && (
                      <a
                        href={`https://maps.google.com/?q=${a.latitude},${a.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-extrabold text-[#141414] underline"
                      >
                        Open GPS Coordinates ({a.latitude.toFixed(4)}, {a.longitude.toFixed(4)})
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={Boolean(busyId)}
                      onClick={() => updateAlert(a.id, "INVESTIGATING")}
                      className="rounded-xl border-2 border-[#141414] bg-[#FEF3C7] px-3 py-1.5 text-xs font-black"
                    >
                      Investigating
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(busyId)}
                      onClick={() => updateAlert(a.id, "RESOLVED")}
                      className="rounded-xl border-2 border-[#141414] bg-[#C6F432] px-3 py-1.5 text-xs font-black"
                    >
                      Resolve
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(busyId)}
                      onClick={() => updateAlert(a.id, "FALSE_ALARM")}
                      className="rounded-xl border-2 border-[#141414] bg-white px-3 py-1.5 text-xs font-bold"
                    >
                      False Alarm
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "tickets" && (
        <div className="rounded-2xl border-2 border-[#141414] bg-white shadow-[3px_3px_0_#141414]">
          {tickets.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-12 text-center">
              <MessageSquareText className="h-8 w-8 text-[#5C5954]" />
              <p className="font-display text-base font-black text-[#141414]">No Help Tickets</p>
            </div>
          ) : (
            <div className="divide-y divide-[#141414]/15">
              {tickets.map((t) => (
                <div key={t.id} className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={t.status} />
                      <span className="rounded border border-[#141414] bg-[#FFF8EE] px-2 py-0.5 font-mono text-[10px] font-black">
                        {t.category}
                      </span>
                    </div>
                    <h4 className="font-display text-base font-black text-[#141414]">{t.subject}</h4>
                    <p className="text-xs font-medium text-[#5C5954]">{t.description}</p>
                    <div className="text-[11px] font-semibold text-[#5C5954]">
                      From: {t.userName} {t.userPhone ? `| ${t.userPhone}` : ""}{" "}
                      {t.userEmail ? `| ${t.userEmail}` : ""}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    {t.status !== "IN_PROGRESS" && (
                      <button
                        type="button"
                        disabled={Boolean(busyId)}
                        onClick={() => updateTicket(t.id, "IN_PROGRESS")}
                        className="rounded-xl border-2 border-[#141414] bg-[#FFD23F] px-3 py-1.5 text-xs font-black"
                      >
                        In Progress
                      </button>
                    )}
                    {t.status !== "RESOLVED" && (
                      <button
                        type="button"
                        disabled={Boolean(busyId)}
                        onClick={() => updateTicket(t.id, "RESOLVED")}
                        className="inline-flex items-center gap-1 rounded-xl border-2 border-[#141414] bg-[#C6F432] px-3 py-1.5 text-xs font-black"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Resolve
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "reviews" && (
        <div className="rounded-2xl border-2 border-[#141414] bg-white shadow-[3px_3px_0_#141414]">
          {reviews.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-12 text-center">
              <Star className="h-8 w-8 text-[#5C5954]" />
              <p className="font-display text-base font-black text-[#141414]">No Reviews Posted Yet</p>
            </div>
          ) : (
            <div className="divide-y divide-[#141414]/15">
              {reviews.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-4 p-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-[#141414]">
                      <span className="inline-flex items-center gap-1 rounded-lg border border-[#141414] bg-[#FFD23F] px-2 py-0.5 font-mono font-black">
                        <Star className="h-3 w-3 fill-[#141414]" /> {r.score}/5
                      </span>
                      <span>{r.memberName} reviewed {r.hostName}</span>
                      <span className="font-mono text-[#5C5954]">({r.bookingNumber})</span>
                    </div>
                    <p className="mt-1 text-xs text-[#5C5954]">
                      {r.comment || "No written review comment"}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={busyId === r.id + "delete"}
                    onClick={() => deleteReview(r.id)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl border-2 border-[#141414] bg-[#FFE4E6] px-3 py-1.5 text-xs font-extrabold text-[#9F1239]"
                  >
                    {busyId === r.id + "delete" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
