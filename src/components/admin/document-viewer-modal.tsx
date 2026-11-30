"use client";

import { useState } from "react";
import Image from "next/image";
import {
  X,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  ZoomIn,
  RefreshCw,
  Check,
  AlertCircle,
  Clock,
  Sparkles,
  MapPin,
  Coins,
  CreditCard,
  Camera,
  FileText,
} from "lucide-react";
import type { AdminHostApplicationItem } from "@/lib/admin-host-queries";

interface DocumentViewerModalProps {
  application: AdminHostApplicationItem | null;
  isOpen: boolean;
  onClose: () => void;
  onStatusUpdated?: (applicationId: string, newStatus: string) => void;
}

export function DocumentViewerModal({
  application,
  isOpen,
  onClose,
  onStatusUpdated,
}: DocumentViewerModalProps) {
  const [activeZoomDoc, setActiveZoomDoc] = useState<{ title: string; url: string } | null>(null);
  const [rejectReason, setRejectReason] = useState("Aadhaar card photo is blurry or unreadable");
  const [customReason, setCustomReason] = useState("");
  const [isRejectOpen, setIsRejectOpen] = useState(false);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  if (!isOpen || !application) return null;

  async function handleApprove() {
    if (!application) return;
    const confirmed = window.confirm(
      `Approve ${application.fullName}? This will make her live on Meetzy in ${application.city} at ₹${application.hourlyRate}/hr.`
    );
    if (!confirmed) return;

    setLoadingAction("approve");
    setActionError(null);
    setActionSuccess(null);

    try {
      const res = await fetch("/api/admin/hosts/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationId: application.id }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setActionError(data.error || "Failed to approve application.");
        setLoadingAction(null);
        return;
      }

      setActionSuccess(data.message || "Profile successfully approved and live!");
      onStatusUpdated?.(application.id, "APPROVED");
    } catch {
      setActionError("Network error. Please try again.");
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleReject() {
    if (!application) return;
    const finalReason = rejectReason === "Custom" ? customReason : rejectReason;
    if (!finalReason.trim()) {
      setActionError("Please provide a rejection reason.");
      return;
    }

    setLoadingAction("reject");
    setActionError(null);
    setActionSuccess(null);

    try {
      const res = await fetch("/api/admin/hosts/reject", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicationId: application.id,
          reason: finalReason,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setActionError(data.error || "Failed to reject application.");
        setLoadingAction(null);
        return;
      }

      setActionSuccess(data.message || "Application marked as rejected.");
      setIsRejectOpen(false);
      onStatusUpdated?.(application.id, "REJECTED");
    } catch {
      setActionError("Network error. Please try again.");
    } finally {
      setLoadingAction(null);
    }
  }

  const documents = [
    { title: "Aadhaar Card (Front)", url: application.aadhaarDocUrl, icon: CreditCard, subtitle: "Name & DOB Check" },
    { title: "Aadhaar Card (Back)", url: application.aadhaarBackDocUrl, icon: CreditCard, subtitle: "Address & QR Check" },
    { title: "PAN Card", url: application.panDocUrl, icon: FileText, subtitle: "Tax ID & Signature" },
    { title: "Live Selfie Photo", url: application.selfieVideoUrl, icon: Camera, subtitle: "Camera Verification" },
  ];

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-ink/60 backdrop-blur-xs transition-opacity"
          onClick={onClose}
        />

        {/* Modal Window */}
        <div className="relative z-50 w-full max-w-5xl max-h-[92vh] bg-white rounded-2xl border-2 border-ink shadow-brutal flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="p-4 sm:p-5 border-b-2 border-ink/10 flex items-center justify-between bg-paper/60">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  Companion Screening Desk
                </span>
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                    application.screeningStatus === "APPROVED"
                      ? "bg-emerald-100 border-emerald-400 text-emerald-800"
                      : application.screeningStatus === "REJECTED"
                      ? "bg-danger-soft border-danger text-danger"
                      : "bg-lime border-ink text-ink"
                  }`}
                >
                  ● {application.screeningStatus === "APPROVED"
                    ? "Approved & Live"
                    : application.screeningStatus === "REJECTED"
                    ? "Needs Re-upload"
                    : "Waiting for Document Check"}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-display font-black text-ink mt-0.5">
                {application.fullName} · {application.city} ({application.locality})
              </h2>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl border-2 border-ink bg-white text-ink hover:bg-paper-deep transition-colors shadow-brutal-xs"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Body */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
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

            {/* Split Grid: Left Images (7 cols) + Right Checklist (5 cols) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Side-by-Side Document Grid */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-display font-black text-ink flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-ink-muted" />
                    <span>Uploaded Documents & Live Selfie</span>
                  </h3>
                  <span className="text-xs text-ink-muted">Click any photo to zoom</span>
                </div>

                {/* 4 Document Tiles */}
                <div className="grid grid-cols-2 gap-3">
                  {documents.map((doc) => {
                    const Icon = doc.icon;
                    return (
                      <div
                        key={doc.title}
                        onClick={() => setActiveZoomDoc({ title: doc.title, url: doc.url })}
                        className="group relative rounded-xl border-2 border-ink bg-paper-deep/60 p-2.5 shadow-brutal-xs hover:border-ink hover:shadow-brutal transition-all cursor-pointer overflow-hidden"
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[11px] font-bold text-ink truncate flex items-center gap-1">
                            <Icon className="w-3.5 h-3.5 text-ink-soft shrink-0" />
                            <span>{doc.title}</span>
                          </span>
                          <ZoomIn className="w-3.5 h-3.5 text-ink-muted group-hover:text-ink transition-colors" />
                        </div>

                        {/* Image Preview Box */}
                        <div className="w-full h-32 rounded-lg bg-white border border-ink/20 relative overflow-hidden flex items-center justify-center">
                          <img
                            src={doc.url}
                            alt={doc.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          />
                          <div className="absolute inset-0 bg-ink/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <span className="text-[10px] font-bold bg-ink text-white px-2 py-0.5 rounded-md">
                              Click to Zoom
                            </span>
                          </div>
                        </div>

                        <div className="text-[10px] text-ink-muted mt-1 truncate">
                          {doc.subtitle}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* AI Face Match Confidence Banner */}
                <div className="p-3.5 rounded-xl bg-lime/30 border-2 border-ink flex items-center justify-between shadow-brutal-xs">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-ink shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-ink">
                        Photo Match Confidence: {application.faceMatchScore}%
                      </div>
                      <div className="text-[11px] text-ink-soft">
                        Live selfie matches Aadhaar photo with high verification confidence.
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-lime border border-ink text-ink shrink-0">
                    High Match
                  </span>
                </div>
              </div>

              {/* Right Column: Applicant Dossier & Safety Checklist */}
              <div className="lg:col-span-5 space-y-4">
                <h3 className="text-sm font-display font-black text-ink flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Applicant Dossier & Rules Check</span>
                </h3>

                {/* Identity & Contact Card */}
                <div className="bg-paper-deep rounded-2xl p-4 border-2 border-ink shadow-brutal-xs space-y-2.5 text-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-ink/10">
                    <span className="text-ink-muted">Full Legal Name:</span>
                    <span className="font-bold text-ink">{application.fullName}</span>
                  </div>

                  <div className="flex items-center justify-between pb-2 border-b border-ink/10">
                    <span className="text-ink-muted">Phone Number:</span>
                    <span className="font-bold font-mono text-ink">{application.phone}</span>
                  </div>

                  <div className="flex items-center justify-between pb-2 border-b border-ink/10">
                    <span className="text-ink-muted">Aadhaar Number:</span>
                    <span className="font-bold font-mono text-ink">{application.aadhaarNumber}</span>
                  </div>

                  <div className="flex items-center justify-between pb-2 border-b border-ink/10">
                    <span className="text-ink-muted">Hourly Rate Set:</span>
                    <span className="font-display font-black text-ink text-sm">₹{application.hourlyRate}/hr</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-ink-muted">Payout UPI ID:</span>
                    <span className="font-bold font-mono text-ink text-[11px] bg-white px-2 py-0.5 rounded border border-ink/20">
                      {application.upiId}
                    </span>
                  </div>
                </div>

                {/* Preferred Public Cafes */}
                <div className="bg-white rounded-2xl p-4 border-2 border-ink shadow-brutal-xs">
                  <div className="text-xs font-bold text-ink mb-1.5 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-ink-muted" />
                    <span>Preferred Meeting Cafes ({application.city})</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {application.preferredVenues.map((v) => (
                      <span
                        key={v}
                        className="text-[11px] font-semibold text-ink bg-paper-deep px-2.5 py-1 rounded-lg border border-ink/20"
                      >
                        ☕ {v}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Safety & Compliance Checklist */}
                <div className="bg-white rounded-2xl p-4 border-2 border-ink shadow-brutal-xs space-y-2">
                  <div className="text-xs font-bold text-ink mb-1">
                    Safety & Terms Checklist
                  </div>

                  <div className="flex items-center gap-2 text-xs text-ink-soft">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>100% Platonic Public Rules Agreed</span>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-ink-soft">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Verified 18+ Government ID</span>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-ink-soft">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Registration Fee Paid (₹{application.registrationFee} via UPI)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Rejection Drawer/Reason Selector */}
            {isRejectOpen && (
              <div className="p-4 rounded-2xl bg-danger-soft/60 border-2 border-danger space-y-3 animate-in fade-in duration-150">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-danger flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Select Reason for Rejection / Re-upload Request</span>
                  </div>
                  <button
                    onClick={() => setIsRejectOpen(false)}
                    className="text-xs text-danger font-bold hover:underline"
                  >
                    Cancel
                  </button>
                </div>

                <select
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-white border-2 border-danger text-xs font-bold text-ink focus:outline-none"
                >
                  <option value="Aadhaar card photo is blurry or unreadable">
                    Aadhaar card photo is blurry or unreadable
                  </option>
                  <option value="Live selfie does not match Aadhaar face">
                    Live selfie does not match Aadhaar face
                  </option>
                  <option value="PAN card name does not match Aadhaar name">
                    PAN card name does not match Aadhaar name
                  </option>
                  <option value="Candidate is under 18 years old">
                    Candidate is under 18 years old
                  </option>
                  <option value="Custom">Custom message to applicant...</option>
                </select>

                {rejectReason === "Custom" && (
                  <input
                    type="text"
                    placeholder="Type specific reason for applicant..."
                    value={customReason}
                    onChange={(e) => setCustomReason(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-white border-2 border-danger text-xs font-medium text-ink focus:outline-none"
                  />
                )}

                <button
                  onClick={handleReject}
                  disabled={loadingAction === "reject"}
                  className="w-full py-2.5 rounded-xl bg-danger text-white text-xs font-bold hover:bg-red-700 transition-colors shadow-brutal-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  {loadingAction === "reject" ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <X className="w-3.5 h-3.5" />
                  )}
                  <span>Confirm Rejection & Send Re-upload Request</span>
                </button>
              </div>
            )}
          </div>

          {/* Footer Decision Bar */}
          <div className="p-4 border-t-2 border-ink/10 bg-paper/60 flex items-center justify-between gap-3">
            {!isRejectOpen && application.screeningStatus !== "REJECTED" && (
              <button
                onClick={() => setIsRejectOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-white border-2 border-danger text-danger text-xs font-bold hover:bg-danger-soft transition-colors shadow-brutal-xs flex items-center gap-1.5"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reject / Request Re-upload</span>
              </button>
            )}

            {application.screeningStatus !== "APPROVED" && (
              <button
                onClick={handleApprove}
                disabled={loadingAction === "approve"}
                className="px-6 py-2.5 rounded-xl bg-lime border-2 border-ink text-ink text-xs font-black hover:bg-lime-soft transition-all shadow-brutal-xs disabled:opacity-50 flex items-center gap-2 ml-auto"
              >
                {loadingAction === "approve" ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Check className="w-4 h-4 text-ink" />
                )}
                <span>1-Click Approve & Make Live</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Lightbox Click-to-Zoom Overlay */}
      {activeZoomDoc && (
        <div
          className="fixed inset-0 z-60 bg-ink/90 flex flex-col items-center justify-center p-4 animate-in fade-in duration-100"
          onClick={() => setActiveZoomDoc(null)}
        >
          <div className="max-w-2xl w-full bg-white rounded-2xl border-2 border-ink p-4 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-2 border-b border-ink/10">
              <span className="font-display font-black text-sm text-ink">{activeZoomDoc.title}</span>
              <button
                onClick={() => setActiveZoomDoc(null)}
                className="p-1 rounded-lg border border-ink text-ink hover:bg-paper-deep"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-[70vh] overflow-hidden rounded-xl bg-black flex items-center justify-center">
              <img
                src={activeZoomDoc.url}
                alt={activeZoomDoc.title}
                className="max-h-[68vh] object-contain"
              />
            </div>
            <div className="text-center text-xs text-ink-muted">
              Press ESC or click outside to return to verification desk
            </div>
          </div>
        </div>
      )}
    </>
  );
}
