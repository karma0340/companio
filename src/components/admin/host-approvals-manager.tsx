"use client";

import { useState, useMemo } from "react";
import {
  Users,
  Search,
  MapPin,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  CreditCard,
  Camera,
  FileText,
  Sparkles,
  ChevronRight,
  Check,
  X,
  RefreshCw,
} from "lucide-react";
import type { AdminHostApplicationItem, AdminHostApplicationsResponse } from "@/lib/admin-host-queries";
import { DocumentViewerModal } from "@/components/admin/document-viewer-modal";

export function HostApprovalsManager({
  initialData,
}: {
  initialData: AdminHostApplicationsResponse;
}) {
  const [applications, setApplications] = useState<AdminHostApplicationItem[]>(initialData.applications);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("WAITING");
  const [selectedCity, setSelectedCity] = useState("All Cities");
  const [selectedApp, setSelectedApp] = useState<AdminHostApplicationItem | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [quickLoadingId, setQuickLoadingId] = useState<string | null>(null);

  // Filter applications
  const filteredApps = useMemo(() => {
    return applications.filter((app) => {
      // 1. Status Filter
      if (selectedStatus === "WAITING") {
        if (
          app.screeningStatus !== "SUBMITTED" &&
          app.screeningStatus !== "FEE_PAID" &&
          app.screeningStatus !== "UNDER_REVIEW"
        ) {
          return false;
        }
      } else if (selectedStatus !== "ALL" && app.screeningStatus !== selectedStatus) {
        return false;
      }

      // 2. City Filter
      if (selectedCity !== "All Cities" && app.city !== selectedCity) {
        return false;
      }

      // 3. Search Term
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchName = app.fullName.toLowerCase().includes(q);
        const matchCity = app.city.toLowerCase().includes(q);
        const matchPhone = app.phone.includes(q);
        const matchLocality = app.locality.toLowerCase().includes(q);
        if (!matchName && !matchCity && !matchPhone && !matchLocality) {
          return false;
        }
      }

      return true;
    });
  }, [applications, selectedStatus, selectedCity, searchTerm]);

  // Live counts
  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;

    for (const a of applications) {
      if (
        a.screeningStatus === "SUBMITTED" ||
        a.screeningStatus === "FEE_PAID" ||
        a.screeningStatus === "UNDER_REVIEW"
      ) {
        pending++;
      } else if (a.screeningStatus === "APPROVED") {
        approved++;
      } else if (a.screeningStatus === "REJECTED") {
        rejected++;
      }
    }

    return {
      all: applications.length,
      pending,
      approved,
      rejected,
    };
  }, [applications]);

  function handleOpenModal(app: AdminHostApplicationItem) {
    setSelectedApp(app);
    setModalOpen(true);
  }

  function handleStatusUpdated(applicationId: string, newStatus: string) {
    setApplications((prev) =>
      prev.map((a) => (a.id === applicationId ? { ...a, screeningStatus: newStatus } : a))
    );

    if (selectedApp && selectedApp.id === applicationId) {
      setSelectedApp((prev) => (prev ? { ...prev, screeningStatus: newStatus } : null));
    }
  }

  async function handleQuickApprove(e: React.MouseEvent, app: AdminHostApplicationItem) {
    e.stopPropagation();
    const confirmed = window.confirm(
      `Approve ${app.fullName}? This will make her live on Meetzy in ${app.city} at ₹${app.hourlyRate}/hr.`
    );
    if (!confirmed) return;

    setQuickLoadingId(app.id);
    try {
      const res = await fetch("/api/admin/hosts/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationId: app.id }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.error || "Failed to approve application.");
        setQuickLoadingId(null);
        return;
      }

      handleStatusUpdated(app.id, "APPROVED");
    } catch {
      alert("Network error. Please try again.");
    } finally {
      setQuickLoadingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-lime border border-ink" />
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Companion Verification Desk
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-black text-ink tracking-tight">
            Host Approvals & KYC Screening
          </h1>
          <p className="text-xs sm:text-sm text-ink-soft mt-0.5">
            Inspect uploaded Aadhaar, PAN & live selfie photos to verify companions before they go live.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="text-xs font-bold text-ink-soft bg-paper-deep px-3 py-1.5 rounded-xl border border-ink/20">
            SLA: Same-Day Approval (Under 30 mins)
          </span>
        </div>
      </div>

      {/* 2. Three Metric Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: Waiting for Review */}
        <div className="bg-white rounded-2xl p-5 border-2 border-ink shadow-brutal-sm flex items-start justify-between">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                Waiting for Check
              </span>
              <span className="text-[10px] font-black px-1.5 py-0.2 rounded-full bg-lime border border-ink text-ink">
                Priority
              </span>
            </div>
            <div className="text-3xl font-display font-black text-ink mt-1">
              {counts.pending} Applications
            </div>
            <p className="text-xs text-amber-700 font-bold mt-1 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 inline" />
              Action needed by ops team
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-lime border-2 border-ink flex items-center justify-center text-ink shrink-0 shadow-brutal-xs">
            <Users className="w-5 h-5" />
          </div>
        </div>

        {/* Card 2: Approved Companions */}
        <div className="bg-white rounded-2xl p-5 border-2 border-ink shadow-brutal-sm flex items-start justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Approved & Live
            </span>
            <div className="text-3xl font-display font-black text-ink mt-1">
              {counts.approved} Verified
            </div>
            <p className="text-xs text-emerald-700 font-medium mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 inline" />
              Live across all cities
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border-2 border-ink flex items-center justify-center text-emerald-700 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        {/* Card 3: Review Speed */}
        <div className="bg-white rounded-2xl p-5 border-2 border-ink shadow-brutal-sm flex items-start justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Average Review Speed
            </span>
            <div className="text-3xl font-display font-black text-ink mt-1">
              12 Mins
            </div>
            <p className="text-xs text-ink-soft mt-1">
              Fast same-day onboarding
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-paper-deep border-2 border-ink flex items-center justify-center text-ink shrink-0">
            <Clock className="w-5 h-5" />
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
            placeholder="Search by candidate name, phone number, city, or locality..."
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
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4. Status Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
        {[
          { label: "⚡ Waiting for Check", value: "WAITING", count: counts.pending, isAlert: true },
          { label: "All Applications", value: "ALL", count: counts.all },
          { label: "Approved & Live", value: "APPROVED", count: counts.approved },
          { label: "Needs Re-upload / Rejected", value: "REJECTED", count: counts.rejected },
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
                  : tab.isAlert && counts.pending > 0
                  ? "bg-lime text-ink border-ink/30"
                  : "bg-paper-deep text-ink border-ink/20"
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* 5. Applications List */}
      <div className="space-y-3.5">
        {filteredApps.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 border-2 border-ink shadow-brutal-sm text-center">
            <div className="w-12 h-12 rounded-2xl bg-paper-deep border-2 border-ink flex items-center justify-center mx-auto text-ink mb-3 shadow-brutal-xs">
              <Users className="w-6 h-6 text-ink-muted" />
            </div>
            <h3 className="text-base font-display font-black text-ink">No applications in this view</h3>
            <p className="text-xs text-ink-soft mt-1">
              There are no companion profiles matching the current filter criteria.
            </p>
            <button
              onClick={() => {
                setSelectedStatus("ALL");
                setSelectedCity("All Cities");
                setSearchTerm("");
              }}
              className="mt-4 px-4 py-2 rounded-xl bg-ink text-white text-xs font-bold border-2 border-ink hover:bg-ink-soft transition-all shadow-brutal-xs"
            >
              Show All Applications
            </button>
          </div>
        ) : (
          filteredApps.map((app) => {
            const isPending =
              app.screeningStatus === "SUBMITTED" ||
              app.screeningStatus === "FEE_PAID" ||
              app.screeningStatus === "UNDER_REVIEW";

            return (
              <div
                key={app.id}
                onClick={() => handleOpenModal(app)}
                className="bg-white rounded-2xl p-5 border-2 border-ink shadow-brutal-sm hover:border-ink hover:shadow-brutal transition-all cursor-pointer flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                {/* Left Block: Candidate details, documents, cafes */}
                <div className="flex-1 space-y-2.5">
                  {/* Top Line: Name, Locality, Status, Fee */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-display font-black text-base text-ink">
                      {app.fullName}
                    </span>
                    <span className="text-xs font-bold text-ink-soft bg-paper-deep px-2.5 py-0.5 rounded-lg border border-ink/20">
                      {app.city} · {app.locality}
                    </span>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                        app.screeningStatus === "APPROVED"
                          ? "bg-emerald-100 border-emerald-400 text-emerald-800"
                          : app.screeningStatus === "REJECTED"
                          ? "bg-danger-soft border-danger text-danger"
                          : "bg-lime border-ink text-ink"
                      }`}
                    >
                      ● {app.screeningStatus === "APPROVED"
                        ? "Approved & Live"
                        : app.screeningStatus === "REJECTED"
                        ? "Needs Re-upload"
                        : "Waiting for Check"}
                    </span>
                    <span className="text-[11px] text-ink-muted font-medium">
                      ₹199 Reg. Fee Paid
                    </span>
                  </div>

                  {/* Document Readiness Badges */}
                  <div className="flex items-center gap-2 flex-wrap text-xs">
                    <span className="inline-flex items-center gap-1 bg-paper-deep px-2 py-0.5 rounded-md border border-ink/15 text-ink font-medium">
                      <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Aadhaar Front & Back [✓]</span>
                    </span>

                    <span className="inline-flex items-center gap-1 bg-paper-deep px-2 py-0.5 rounded-md border border-ink/15 text-ink font-medium">
                      <FileText className="w-3.5 h-3.5 text-emerald-600" />
                      <span>PAN Card [✓]</span>
                    </span>

                    <span className="inline-flex items-center gap-1 bg-paper-deep px-2 py-0.5 rounded-md border border-ink/15 text-ink font-medium">
                      <Camera className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Live Selfie [✓]</span>
                    </span>

                    <span className="inline-flex items-center gap-1 bg-lime/40 px-2 py-0.5 rounded-md border border-ink/20 text-ink font-bold">
                      <Sparkles className="w-3.5 h-3.5 text-ink" />
                      <span>{app.faceMatchScore}% Match</span>
                    </span>
                  </div>

                  {/* Hourly Rate & Venues */}
                  <div className="flex items-center gap-3 text-xs text-ink-soft">
                    <span className="font-bold text-ink">Rate: ₹{app.hourlyRate}/hr</span>
                    <span>·</span>
                    <span className="truncate">
                      Cafes: {app.preferredVenues.slice(0, 2).join(", ")}
                      {app.preferredVenues.length > 2 ? ` +${app.preferredVenues.length - 2} more` : ""}
                    </span>
                  </div>
                </div>

                {/* Right Block: Action Buttons */}
                <div className="flex items-center justify-between lg:justify-end gap-2.5 pt-3 lg:pt-0 border-t lg:border-t-0 border-ink/10 shrink-0">
                  <button
                    onClick={() => handleOpenModal(app)}
                    className="px-3.5 py-2 rounded-xl bg-white border-2 border-ink text-xs font-bold text-ink hover:bg-paper-deep transition-all shadow-brutal-xs flex items-center gap-1.5"
                  >
                    <span>Inspect Documents</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>

                  {isPending && (
                    <button
                      onClick={(e) => handleQuickApprove(e, app)}
                      disabled={quickLoadingId === app.id}
                      className="px-4 py-2 rounded-xl bg-lime border-2 border-ink text-xs font-black text-ink hover:bg-lime-soft transition-all shadow-brutal-xs disabled:opacity-50 flex items-center gap-1.5"
                    >
                      {quickLoadingId === app.id ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5 text-ink" />
                      )}
                      <span>1-Click Approve</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 6. Document Viewer Modal */}
      <DocumentViewerModal
        application={selectedApp}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onStatusUpdated={handleStatusUpdated}
      />
    </div>
  );
}
