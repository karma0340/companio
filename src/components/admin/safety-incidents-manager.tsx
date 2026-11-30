"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import {
  ShieldAlert,
  AlertTriangle,
  Flame,
  Clock,
  CheckCircle2,
  Phone,
  MapPin,
  ExternalLink,
  Search,
  MessageSquare,
  HelpCircle,
  ChevronRight,
  User,
  ShieldCheck,
  Send,
} from "lucide-react";
import type {
  AdminSafetyAlertItem,
  AdminGrievanceTicketItem,
  AdminSafetyResponse,
} from "@/lib/admin-safety-queries";
import { IncidentDetailDrawer } from "@/components/admin/incident-detail-drawer";

export function SafetyIncidentsManager({
  initialData,
}: {
  initialData: AdminSafetyResponse;
}) {
  const [activeTab, setActiveTab] = useState<"ALERTS" | "TICKETS">("ALERTS");
  const [alerts, setAlerts] = useState<AdminSafetyAlertItem[]>(initialData.alerts);
  const [tickets, setTickets] = useState<AdminGrievanceTicketItem[]>(initialData.tickets);
  const [counts, setCounts] = useState(initialData.counts);

  const [alertFilter, setAlertFilter] = useState<"ALL" | "ACTIVE" | "INVESTIGATING" | "RESOLVED">("ALL");
  const [ticketFilter, setTicketFilter] = useState<"ALL" | "OPEN" | "IN_PROGRESS" | "RESOLVED">("ALL");
  const [searchTerm, setSearchTerm] = useState("");

  const [selectedAlert, setSelectedAlert] = useState<AdminSafetyAlertItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [ticketUpdatingId, setTicketUpdatingId] = useState<string | null>(null);

  // Filter Alerts
  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      if (alertFilter !== "ALL") {
        if (alertFilter === "RESOLVED") {
          if (a.status !== "RESOLVED" && a.status !== "FALSE_ALARM") return false;
        } else if (a.status !== alertFilter) {
          return false;
        }
      }

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchCaller = a.triggeredByName.toLowerCase().includes(q) || a.triggeredByPhone.includes(q);
        const matchCompanion = a.companionName.toLowerCase().includes(q) || a.companionPhone.includes(q);
        const matchMember = a.memberName.toLowerCase().includes(q) || a.memberPhone.includes(q);
        const matchBooking = a.bookingNumber.toLowerCase().includes(q);
        const matchCity = a.city.toLowerCase().includes(q);
        if (!matchCaller && !matchCompanion && !matchMember && !matchBooking && !matchCity) {
          return false;
        }
      }

      return true;
    });
  }, [alerts, alertFilter, searchTerm]);

  // Filter Tickets
  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (ticketFilter !== "ALL" && t.status !== ticketFilter) {
        return false;
      }

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchUser = t.userName.toLowerCase().includes(q) || t.userPhone.includes(q);
        const matchSubject = t.subject.toLowerCase().includes(q);
        const matchDesc = t.description.toLowerCase().includes(q);
        if (!matchUser && !matchSubject && !matchDesc) {
          return false;
        }
      }

      return true;
    });
  }, [tickets, ticketFilter, searchTerm]);

  const handleAlertStatusUpdated = (alertId: string, newStatus: string) => {
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === alertId
          ? {
              ...a,
              status: newStatus as any,
              resolvedAt: newStatus === "RESOLVED" || newStatus === "FALSE_ALARM" ? new Date().toISOString() : null,
            }
          : a
      )
    );
    // Update top metrics
    setCounts((prev) => ({
      ...prev,
      activeEmergencyAlerts: alerts.filter((a) => (a.id === alertId ? newStatus === "ACTIVE" : a.status === "ACTIVE")).length,
      investigatingAlerts: alerts.filter((a) => (a.id === alertId ? newStatus === "INVESTIGATING" : a.status === "INVESTIGATING")).length,
      totalResolvedThisMonth: prev.totalResolvedThisMonth + 1,
    }));
  };

  const handleUpdateTicketStatus = async (ticketId: string, status: "IN_PROGRESS" | "RESOLVED") => {
    setTicketUpdatingId(ticketId);
    try {
      const res = await fetch("/api/admin/safety/ticket-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticketId, status }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update ticket.");
      }

      setTickets((prev) =>
        prev.map((t) => (t.id === ticketId ? { ...t, status } : t))
      );
    } catch (err: any) {
      alert(err.message || "Failed to update ticket.");
    } finally {
      setTicketUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 border border-[#141414] animate-ping" />
            <span className="text-xs font-black uppercase tracking-wider text-neutral-500 font-mono">
              24/7 Rapid Response Desk
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#141414] tracking-tight mt-1">
            Safety, SOS &amp; Incident Control
          </h1>
          <p className="text-sm font-bold text-neutral-600 mt-1">
            Live emergency panic alerts, GPS coordinates, automatic escrow freezes, and member grievances.
          </p>
        </div>

        {/* Emergency Escalation Pill */}
        <div className="flex items-center gap-2">
          <a
            href="tel:112"
            className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-black text-xs uppercase tracking-wider rounded-xl border-2 border-[#141414] shadow-brutal-sm flex items-center gap-2 cursor-pointer transition-transform active:translate-y-0.5"
          >
            <Phone className="w-4 h-4" /> Dial 112 (National Police)
          </a>
        </div>
      </div>

      {/* 4 Top Emergency Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Live SOS Triggers */}
        <div className={`rounded-2xl p-5 border-2 border-[#141414] shadow-brutal-sm relative overflow-hidden ${
          counts.activeEmergencyAlerts > 0 ? "bg-[#FEE2E2]" : "bg-white"
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-[#DC2626]">
              Live Emergency SOS
            </span>
            <span className={`w-7 h-7 rounded-lg border border-[#141414] flex items-center justify-center font-black text-xs ${
              counts.activeEmergencyAlerts > 0 ? "bg-red-600 text-white animate-pulse" : "bg-neutral-100 text-neutral-600"
            }`}>
              {counts.activeEmergencyAlerts}
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-[#141414]">
              {counts.activeEmergencyAlerts}
            </span>
            <span className="text-xs font-bold text-neutral-600">Active Alert{counts.activeEmergencyAlerts === 1 ? "" : "s"}</span>
          </div>
          <p className="text-xs font-bold text-[#DC2626] mt-1 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5" /> Requires immediate contact
          </p>
        </div>

        {/* Metric 2: Under Investigation */}
        <div className="bg-[#FFF1C2] rounded-2xl p-5 border-2 border-[#141414] shadow-brutal-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-[#8C6B00]">
              Under Investigation
            </span>
            <span className="w-7 h-7 rounded-lg bg-white border border-[#141414] flex items-center justify-center font-bold text-xs text-[#8C6B00]">
              {counts.investigatingAlerts}
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-[#141414]">
              {counts.investigatingAlerts}
            </span>
            <span className="text-xs font-bold text-neutral-600">Being Checked</span>
          </div>
          <p className="text-xs font-bold text-[#8C6B00] mt-1 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Escrow payout held
          </p>
        </div>

        {/* Metric 3: Grievance Tickets */}
        <div className="bg-white rounded-2xl p-5 border-2 border-[#141414] shadow-brutal-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-neutral-500">
              Open Support Tickets
            </span>
            <span className="w-7 h-7 rounded-lg bg-[#C6F432] border border-[#141414] flex items-center justify-center font-black text-xs text-[#141414]">
              {counts.openTickets}
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-[#141414]">
              {counts.openTickets}
            </span>
            <span className="text-xs font-bold text-neutral-600">Tickets</span>
          </div>
          <p className="text-xs font-bold text-neutral-500 mt-1 flex items-center gap-1">
            <MessageSquare className="w-3.5 h-3.5" /> Member feedback &amp; reports
          </p>
        </div>

        {/* Metric 4: Resolved */}
        <div className="bg-[#E6F9D5] rounded-2xl p-5 border-2 border-[#141414] shadow-brutal-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-[#246115]">
              Resolved &amp; Safe
            </span>
            <span className="w-7 h-7 rounded-lg bg-white border border-[#141414] flex items-center justify-center font-bold text-xs text-[#246115]">
              {counts.totalResolvedThisMonth}
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-[#141414]">
              {counts.totalResolvedThisMonth}
            </span>
            <span className="text-xs font-bold text-neutral-600">This Month</span>
          </div>
          <p className="text-xs font-bold text-[#246115] mt-1 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> Verified closed safely
          </p>
        </div>
      </div>

      {/* Main Control Card: Tabs & Search */}
      <div className="bg-white rounded-2xl p-4 border-2 border-[#141414] shadow-brutal-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Main Tab Switcher */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("ALERTS")}
              className={`px-4 py-2 rounded-xl font-black text-xs uppercase tracking-wider cursor-pointer border-2 transition-all flex items-center gap-2 ${
                activeTab === "ALERTS"
                  ? "bg-[#141414] text-white border-[#141414] shadow-brutal-xs"
                  : "bg-white text-neutral-700 border-neutral-300 hover:border-[#141414]"
              }`}
            >
              <Flame className="w-4 h-4 text-red-500" />
              Emergency SOS Alerts ({alerts.length})
            </button>
            <button
              onClick={() => setActiveTab("TICKETS")}
              className={`px-4 py-2 rounded-xl font-black text-xs uppercase tracking-wider cursor-pointer border-2 transition-all flex items-center gap-2 ${
                activeTab === "TICKETS"
                  ? "bg-[#141414] text-white border-[#141414] shadow-brutal-xs"
                  : "bg-white text-neutral-700 border-neutral-300 hover:border-[#141414]"
              }`}
            >
              <MessageSquare className="w-4 h-4 text-emerald-600" />
              Support &amp; Grievance Tickets ({tickets.length})
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative min-w-[280px]">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={
                activeTab === "ALERTS"
                  ? "Search caller, host, booking # or city..."
                  : "Search ticket user, phone or subject..."
              }
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border-2 border-[#141414] bg-[#FFF8EE] text-xs font-bold text-[#141414] placeholder:text-neutral-400 focus:outline-hidden"
            />
          </div>
        </div>

        {/* Sub-Filters */}
        {activeTab === "ALERTS" ? (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-neutral-200">
            <span className="text-xs font-black uppercase text-neutral-400 mr-1">Filter:</span>
            <button
              onClick={() => setAlertFilter("ALL")}
              className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                alertFilter === "ALL" ? "bg-[#141414] text-white border-[#141414]" : "bg-neutral-100 text-neutral-700 border-neutral-300"
              }`}
            >
              All Incidents
            </button>
            <button
              onClick={() => setAlertFilter("ACTIVE")}
              className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                alertFilter === "ACTIVE" ? "bg-red-600 text-white border-red-600" : "bg-red-50 text-red-700 border-red-200"
              }`}
            >
              🚨 Active SOS Only
            </button>
            <button
              onClick={() => setAlertFilter("INVESTIGATING")}
              className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                alertFilter === "INVESTIGATING" ? "bg-amber-400 text-neutral-900 border-amber-500" : "bg-amber-50 text-amber-800 border-amber-200"
              }`}
            >
              Under Investigation
            </button>
            <button
              onClick={() => setAlertFilter("RESOLVED")}
              className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                alertFilter === "RESOLVED" ? "bg-green-600 text-white border-green-600" : "bg-green-50 text-green-800 border-green-200"
              }`}
            >
              Resolved &amp; Safe
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-neutral-200">
            <span className="text-xs font-black uppercase text-neutral-400 mr-1">Filter:</span>
            <button
              onClick={() => setTicketFilter("ALL")}
              className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                ticketFilter === "ALL" ? "bg-[#141414] text-white border-[#141414]" : "bg-neutral-100 text-neutral-700 border-neutral-300"
              }`}
            >
              All Tickets
            </button>
            <button
              onClick={() => setTicketFilter("OPEN")}
              className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                ticketFilter === "OPEN" ? "bg-amber-400 text-neutral-900 border-amber-500" : "bg-amber-50 text-amber-800 border-amber-200"
              }`}
            >
              Open
            </button>
            <button
              onClick={() => setTicketFilter("IN_PROGRESS")}
              className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                ticketFilter === "IN_PROGRESS" ? "bg-blue-600 text-white border-blue-600" : "bg-blue-50 text-blue-800 border-blue-200"
              }`}
            >
              In Progress
            </button>
            <button
              onClick={() => setTicketFilter("RESOLVED")}
              className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                ticketFilter === "RESOLVED" ? "bg-green-600 text-white border-green-600" : "bg-green-50 text-green-800 border-green-200"
              }`}
            >
              Resolved
            </button>
          </div>
        )}
      </div>

      {/* Content View: Tab A (Alerts) or Tab B (Tickets) */}
      {activeTab === "ALERTS" ? (
        <div className="space-y-3">
          {filteredAlerts.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 border-2 border-[#141414] text-center shadow-brutal-sm">
              <ShieldCheck className="w-12 h-12 text-green-600 mx-auto mb-3" />
              <h3 className="font-black text-[#141414] text-base">All Clear &amp; Safe</h3>
              <p className="text-xs text-neutral-500 font-bold mt-1">
                {searchTerm ? "No emergency alerts match your search." : "No active panic triggers reported in this category."}
              </p>
            </div>
          ) : (
            filteredAlerts.map((a) => {
              const isUrgent = a.status === "ACTIVE";
              const isInvestigating = a.status === "INVESTIGATING";
              const isResolved = a.status === "RESOLVED";

              return (
                <div
                  key={a.id}
                  onClick={() => {
                    setSelectedAlert(a);
                    setDrawerOpen(true);
                  }}
                  className={`rounded-2xl p-5 border-2 border-[#141414] shadow-brutal-sm hover:shadow-brutal hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                    isUrgent ? "bg-[#FFF5F5] border-red-600" : "bg-white"
                  }`}
                >
                  {/* Alert Urgency & Triggered By */}
                  <div className="flex items-center gap-3 min-w-[240px]">
                    <div className={`w-12 h-12 rounded-xl border-2 border-[#141414] flex items-center justify-center shrink-0 ${
                      isUrgent ? "bg-red-600 text-white animate-pulse" : isInvestigating ? "bg-[#FFF1C2] text-[#8C6B00]" : "bg-[#E6F9D5] text-[#246115]"
                    }`}>
                      {isUrgent ? <Flame className="w-6 h-6" /> : isInvestigating ? <Clock className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-black text-sm text-[#141414]">{a.triggeredByName}</span>
                        <span className={`text-[10px] font-black px-1.5 py-0.2 rounded border border-[#141414] ${
                          a.triggeredByRole === "MEMBER" ? "bg-[#C6F432] text-[#141414]" : "bg-purple-100 text-purple-900"
                        }`}>
                          {a.triggeredByRole === "MEMBER" ? "Member" : "Host"}
                        </span>
                      </div>
                      <p className="font-mono text-xs text-neutral-500 mt-0.5">
                        {a.triggeredByPhone}
                      </p>
                    </div>
                  </div>

                  {/* Booking & Venue */}
                  <div className="min-w-[200px]">
                    <p className="font-mono text-xs font-bold text-[#141414]">#{a.bookingNumber}</p>
                    <p className="text-xs font-medium text-neutral-600 truncate max-w-[220px]">
                      {a.venueName}
                    </p>
                    <p className="text-[11px] text-neutral-400">
                      {a.city} • Escrow: ₹{a.totalAmount} (Locked)
                    </p>
                  </div>

                  {/* GPS Coordinates Badge */}
                  <div className="min-w-[160px]">
                    {a.latitude && a.longitude ? (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-50 border border-red-300 text-red-700 text-xs font-bold">
                        <MapPin className="w-3.5 h-3.5 text-red-600" />
                        <span>GPS Recorded</span>
                      </div>
                    ) : (
                      <span className="text-xs font-bold text-neutral-400">Venue only</span>
                    )}
                    <span className="text-[10px] text-neutral-400 block mt-1">
                      {new Date(a.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>

                  {/* Status Badge & Actions */}
                  <div className="flex items-center justify-between lg:justify-end gap-3 min-w-[210px]">
                    {isUrgent && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black bg-[#DC2626] text-white border border-[#141414] animate-pulse">
                        <Flame className="w-3.5 h-3.5" /> Emergency SOS
                      </span>
                    )}
                    {isInvestigating && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#FFF1C2] text-[#8C6B00] border border-[#8C6B00]/40">
                        <Clock className="w-3.5 h-3.5" /> Investigating
                      </span>
                    )}
                    {isResolved && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#E6F9D5] text-[#246115] border border-[#246115]/40">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Resolved
                      </span>
                    )}
                    {a.status === "FALSE_ALARM" && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-neutral-100 text-neutral-600 border border-neutral-300">
                        <HelpCircle className="w-3.5 h-3.5" /> False Alarm
                      </span>
                    )}

                    <a
                      href={`tel:${a.triggeredByPhone}`}
                      onClick={(e) => e.stopPropagation()}
                      className="p-2 rounded-xl bg-white border-2 border-[#141414] hover:bg-neutral-50 shadow-brutal-xs text-neutral-700 cursor-pointer"
                      title="Quick Call Caller"
                    >
                      <Phone className="w-4 h-4 text-red-600" />
                    </a>

                    <ChevronRight className="w-5 h-5 text-neutral-400" />
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* Tab B: Grievance & Support Tickets */
        <div className="space-y-3">
          {filteredTickets.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 border-2 border-[#141414] text-center shadow-brutal-sm">
              <MessageSquare className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
              <h3 className="font-black text-[#141414] text-base">No Tickets Found</h3>
              <p className="text-xs text-neutral-500 font-bold mt-1">
                No member support tickets found in this filter category.
              </p>
            </div>
          ) : (
            filteredTickets.map((t) => (
              <div
                key={t.id}
                className="bg-white rounded-2xl p-5 border-2 border-[#141414] shadow-brutal-sm space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded border border-[#141414] ${
                      t.category === "SAFETY_INCIDENT" ? "bg-red-100 text-red-800" : "bg-[#C6F432] text-[#141414]"
                    }`}>
                      {t.category.replace(/_/g, " ")}
                    </span>
                    <span className="font-mono text-xs text-neutral-400">
                      Ticket #{t.id.slice(0, 8)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {t.status === "OPEN" && (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FFF1C2] text-[#8C6B00] border border-[#8C6B00]/30">
                        Open
                      </span>
                    )}
                    {t.status === "IN_PROGRESS" && (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-300">
                        In Progress
                      </span>
                    )}
                    {t.status === "RESOLVED" && (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#E6F9D5] text-[#246115] border border-[#246115]/30">
                        Resolved
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <h4 className="font-black text-sm text-[#141414]">{t.subject}</h4>
                  <p className="text-xs font-medium text-neutral-600 mt-1 leading-relaxed">
                    {t.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 text-neutral-500 font-bold">
                    <User className="w-3.5 h-3.5" />
                    <span>{t.userName}</span>
                    <span>•</span>
                    <span className="font-mono">{t.userPhone}</span>
                    <span>•</span>
                    <span className="text-[11px] font-normal">{new Date(t.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {t.status !== "IN_PROGRESS" && t.status !== "RESOLVED" && (
                      <button
                        onClick={() => handleUpdateTicketStatus(t.id, "IN_PROGRESS")}
                        disabled={ticketUpdatingId === t.id}
                        className="px-3 py-1.5 rounded-lg border-2 border-[#141414] bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold text-xs cursor-pointer"
                      >
                        Start Review
                      </button>
                    )}
                    {t.status !== "RESOLVED" && (
                      <button
                        onClick={() => handleUpdateTicketStatus(t.id, "RESOLVED")}
                        disabled={ticketUpdatingId === t.id}
                        className="px-3 py-1.5 rounded-lg border-2 border-[#141414] bg-[#C6F432] hover:bg-[#b8e82a] text-[#141414] font-black text-xs cursor-pointer shadow-brutal-xs"
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Incident Detail Drawer */}
      <IncidentDetailDrawer
        alert={selectedAlert}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onStatusUpdated={handleAlertStatusUpdated}
      />
    </div>
  );
}
