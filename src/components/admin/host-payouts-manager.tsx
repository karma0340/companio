"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import {
  Wallet,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Copy,
  Check,
  Send,
  Building2,
  ChevronRight,
  Download,
  Filter,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { AdminPayoutItem, AdminPayoutsResponse } from "@/lib/admin-payout-queries";
import { PayoutDetailDrawer } from "@/components/admin/payout-detail-drawer";

export function HostPayoutsManager({
  initialData,
}: {
  initialData: AdminPayoutsResponse;
}) {
  const [payouts, setPayouts] = useState<AdminPayoutItem[]>(initialData.payouts);
  const [counts, setCounts] = useState(initialData.counts);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFilter, setSelectedFilter] = useState<"ALL" | "READY" | "IN_HOLD" | "PAID_OUT">("ALL");
  const [selectedPayout, setSelectedPayout] = useState<AdminPayoutItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isBatchProcessing, setIsBatchProcessing] = useState(false);
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Filter payouts
  const filteredPayouts = useMemo(() => {
    return payouts.filter((p) => {
      // 1. Filter Tab
      if (selectedFilter === "READY") {
        if (p.escrowStatus === "RELEASED_TO_HOST" || !p.isHoldCleared || p.hasActiveDispute) return false;
      } else if (selectedFilter === "IN_HOLD") {
        if (p.escrowStatus === "RELEASED_TO_HOST" || p.isHoldCleared) return false;
      } else if (selectedFilter === "PAID_OUT") {
        if (p.escrowStatus !== "RELEASED_TO_HOST") return false;
      }

      // 2. Search
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchName = p.companionName.toLowerCase().includes(q);
        const matchBooking = p.bookingNumber.toLowerCase().includes(q);
        const matchUpi = p.upiId.toLowerCase().includes(q);
        const matchCity = p.city.toLowerCase().includes(q);
        const matchMember = p.memberName.toLowerCase().includes(q);
        if (!matchName && !matchBooking && !matchUpi && !matchCity && !matchMember) {
          return false;
        }
      }

      return true;
    });
  }, [payouts, selectedFilter, searchTerm]);

  const handleCopyUpi = (e: React.MouseEvent, upi: string, id: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(upi);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleOpenDetail = (payout: AdminPayoutItem) => {
    setSelectedPayout(payout);
    setDrawerOpen(true);
  };

  const handlePayoutUpdated = () => {
    // If a payout was released, update state locally
    if (!selectedPayout) return;
    setPayouts((prev) =>
      prev.map((p) =>
        p.bookingId === selectedPayout.bookingId
          ? { ...p, escrowStatus: "RELEASED_TO_HOST" }
          : p
      )
    );
    setCounts((prev) => ({
      ...prev,
      ready: Math.max(0, prev.ready - 1),
      paidOut: prev.paidOut + 1,
      totalDisbursed: prev.totalDisbursed + selectedPayout.companionFee,
      totalReadyAmount: Math.max(0, prev.totalReadyAmount - selectedPayout.companionFee),
    }));
  };

  const handleBatchRelease = async () => {
    setIsBatchProcessing(true);
    setBannerMessage(null);

    try {
      const res = await fetch("/api/admin/payouts/batch-release", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to process batch payouts.");
      }

      setBannerMessage({ type: "success", text: data.message });
      setBatchModalOpen(false);

      // Mark all ready as released locally
      setPayouts((prev) =>
        prev.map((p) =>
          p.isHoldCleared && !p.hasActiveDispute && p.escrowStatus === "HELD_IN_ESCROW"
            ? { ...p, escrowStatus: "RELEASED_TO_HOST" }
            : p
        )
      );
      setCounts((prev) => ({
        ...prev,
        ready: 0,
        paidOut: prev.paidOut + prev.ready,
        totalDisbursed: prev.totalDisbursed + prev.totalReadyAmount,
        totalReadyAmount: 0,
      }));
    } catch (err: any) {
      setBannerMessage({ type: "error", text: err.message || "Failed to process batch payouts." });
    } finally {
      setIsBatchProcessing(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Booking Number",
      "Host Name",
      "Phone",
      "UPI ID",
      "City",
      "Member Name",
      "Host Payout Amount",
      "Status",
      "Ended At",
    ];
    const rows = filteredPayouts.map((p) => [
      p.bookingNumber,
      `"${p.companionName}"`,
      p.companionPhone,
      p.upiId,
      p.city,
      `"${p.memberName}"`,
      p.companionFee,
      p.escrowStatus === "RELEASED_TO_HOST"
        ? "Paid Out"
        : p.isHoldCleared
        ? "Ready to Disburse"
        : "In 48h Hold",
      p.sessionEndedAt,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `meetzy_host_payouts_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#C6F432] border border-[#141414]" />
            <span className="text-xs font-black uppercase tracking-wider text-neutral-500 font-mono">
              Finance & Escrow
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#141414] tracking-tight mt-1">
            Host Payouts to UPI
          </h1>
          <p className="text-sm font-bold text-neutral-600 mt-1">
            Automatic 48-hour cooling holds, 70% companion shares, and one-click direct UPI disbursement.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCsv}
            className="px-4 py-2.5 rounded-xl border-2 border-[#141414] bg-white hover:bg-neutral-50 font-bold text-xs uppercase tracking-wider text-[#141414] shadow-brutal-sm flex items-center gap-2 cursor-pointer transition-transform active:translate-y-0.5"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>

          <button
            onClick={() => setBatchModalOpen(true)}
            disabled={counts.ready === 0}
            className="px-5 py-2.5 rounded-xl border-2 border-[#141414] bg-[#C6F432] hover:bg-[#b8e82a] disabled:opacity-50 disabled:cursor-not-allowed font-black text-xs uppercase tracking-wider text-[#141414] shadow-brutal-sm flex items-center gap-2 cursor-pointer transition-transform active:translate-y-0.5"
          >
            <Send className="w-4 h-4" />
            Batch Pay All Ready ({counts.ready})
          </button>
        </div>
      </div>

      {/* Action Banner */}
      {bannerMessage && (
        <div
          className={`p-4 rounded-2xl border-2 shadow-brutal-sm flex items-center justify-between gap-3 ${
            bannerMessage.type === "success"
              ? "bg-[#E6F9D5] border-[#246115] text-[#246115]"
              : "bg-[#FEE2E2] border-[#DC2626] text-[#DC2626]"
          }`}
        >
          <div className="flex items-center gap-2 font-bold text-sm">
            {bannerMessage.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 shrink-0" />
            )}
            {bannerMessage.text}
          </div>
          <button
            onClick={() => setBannerMessage(null)}
            className="text-xs font-bold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 3 Top Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Metric 1: Ready to Pay */}
        <div className="bg-[#E6F9D5] rounded-2xl p-5 border-2 border-[#141414] shadow-brutal-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-[#246115]">
              Ready to Pay Out
            </span>
            <span className="w-7 h-7 rounded-lg bg-white border border-[#141414] flex items-center justify-center font-bold text-xs text-[#246115]">
              {counts.ready}
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-[#141414]">
              ₹{counts.totalReadyAmount.toLocaleString("en-IN")}
            </span>
          </div>
          <p className="text-xs font-bold text-[#246115] mt-1 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> 48h hold cleared • 0 disputes
          </p>
        </div>

        {/* Metric 2: In 48h Safety Hold */}
        <div className="bg-[#FFF1C2] rounded-2xl p-5 border-2 border-[#141414] shadow-brutal-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-[#8C6B00]">
              In 2-Day Safety Hold
            </span>
            <span className="w-7 h-7 rounded-lg bg-white border border-[#141414] flex items-center justify-center font-bold text-xs text-[#8C6B00]">
              {counts.inHold}
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-[#141414]">
              ₹{counts.totalInHoldAmount.toLocaleString("en-IN")}
            </span>
          </div>
          <p className="text-xs font-bold text-[#8C6B00] mt-1 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Cooling down for safety checks
          </p>
        </div>

        {/* Metric 3: Paid Out to Hosts */}
        <div className="bg-white rounded-2xl p-5 border-2 border-[#141414] shadow-brutal-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-neutral-500">
              Total Paid Out to Hosts
            </span>
            <span className="w-7 h-7 rounded-lg bg-[#C6F432] border border-[#141414] flex items-center justify-center font-black text-xs text-[#141414]">
              {counts.paidOut}
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-[#141414]">
              ₹{counts.totalDisbursed.toLocaleString("en-IN")}
            </span>
          </div>
          <p className="text-xs font-bold text-neutral-500 mt-1 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-green-600" /> Disbursed to host UPI accounts
          </p>
        </div>
      </div>

      {/* Search and Filter Tabs */}
      <div className="bg-white rounded-2xl p-4 border-2 border-[#141414] shadow-brutal-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Status Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSelectedFilter("ALL")}
            className={`px-3.5 py-1.5 rounded-xl font-bold text-xs cursor-pointer border-2 transition-all ${
              selectedFilter === "ALL"
                ? "bg-[#141414] text-white border-[#141414]"
                : "bg-white text-neutral-700 border-neutral-300 hover:border-[#141414]"
            }`}
          >
            All Payouts ({counts.all})
          </button>
          <button
            onClick={() => setSelectedFilter("READY")}
            className={`px-3.5 py-1.5 rounded-xl font-bold text-xs cursor-pointer border-2 transition-all ${
              selectedFilter === "READY"
                ? "bg-[#C6F432] text-[#141414] border-[#141414] shadow-brutal-xs"
                : "bg-white text-neutral-700 border-neutral-300 hover:border-[#141414]"
            }`}
          >
            Ready to Pay ({counts.ready})
          </button>
          <button
            onClick={() => setSelectedFilter("IN_HOLD")}
            className={`px-3.5 py-1.5 rounded-xl font-bold text-xs cursor-pointer border-2 transition-all ${
              selectedFilter === "IN_HOLD"
                ? "bg-[#FFF1C2] text-[#8C6B00] border-[#8C6B00]"
                : "bg-white text-neutral-700 border-neutral-300 hover:border-[#141414]"
            }`}
          >
            In 48h Safety Hold ({counts.inHold})
          </button>
          <button
            onClick={() => setSelectedFilter("PAID_OUT")}
            className={`px-3.5 py-1.5 rounded-xl font-bold text-xs cursor-pointer border-2 transition-all ${
              selectedFilter === "PAID_OUT"
                ? "bg-[#E6F9D5] text-[#246115] border-[#246115]"
                : "bg-white text-neutral-700 border-neutral-300 hover:border-[#141414]"
            }`}
          >
            Paid Out ({counts.paidOut})
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative min-w-[280px]">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search host, booking #, UPI or city..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border-2 border-[#141414] bg-[#FFF8EE] text-xs font-bold text-[#141414] placeholder:text-neutral-400 focus:outline-hidden"
          />
        </div>
      </div>

      {/* Payouts List */}
      <div className="space-y-3">
        {filteredPayouts.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 border-2 border-[#141414] text-center shadow-brutal-sm">
            <Wallet className="w-10 h-10 text-neutral-300 mx-auto mb-3" />
            <h3 className="font-black text-[#141414] text-base">No Payout Records Found</h3>
            <p className="text-xs text-neutral-500 font-bold mt-1">
              {searchTerm ? "No host payouts match your search terms." : "No payouts found in this category."}
            </p>
          </div>
        ) : (
          filteredPayouts.map((p) => {
            const isPaidOut = p.escrowStatus === "RELEASED_TO_HOST";
            const isReady = !isPaidOut && p.isHoldCleared && !p.hasActiveDispute;
            const isInHold = !isPaidOut && !p.isHoldCleared && !p.hasActiveDispute;
            const isDisputed = p.hasActiveDispute;

            return (
              <div
                key={p.bookingId}
                onClick={() => handleOpenDetail(p)}
                className="bg-white rounded-2xl p-5 border-2 border-[#141414] shadow-brutal-sm hover:shadow-brutal hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                {/* Host Companion Info */}
                <div className="flex items-center gap-3 min-w-[220px]">
                  <div className="relative w-12 h-12 rounded-xl overflow-hidden border-2 border-[#141414] shrink-0">
                    <Image
                      src={p.companionAvatar}
                      alt={p.companionName}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <h3 className="font-black text-sm text-[#141414]">{p.companionName}</h3>
                    <p className="text-xs font-bold text-neutral-500">
                      {p.city} • <span className="font-mono text-[11px] text-neutral-400">{p.companionPhone}</span>
                    </p>
                  </div>
                </div>

                {/* Booking & Venue */}
                <div className="min-w-[180px]">
                  <p className="font-mono text-xs font-bold text-[#141414]">#{p.bookingNumber}</p>
                  <p className="text-xs font-medium text-neutral-600 truncate max-w-[200px]">
                    {p.venueName}
                  </p>
                  <p className="text-[11px] text-neutral-400">with {p.memberName}</p>
                </div>

                {/* UPI Receiver Info */}
                <div className="min-w-[190px]">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-black text-[#141414] truncate max-w-[150px]">
                      {p.upiId}
                    </span>
                    <button
                      onClick={(e) => handleCopyUpi(e, p.upiId, p.bookingId)}
                      className="p-1 rounded hover:bg-neutral-100 border border-neutral-300 text-neutral-600 cursor-pointer"
                      title="Copy UPI ID"
                    >
                      {copiedId === p.bookingId ? (
                        <Check className="w-3 h-3 text-green-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                  <span className="text-[10px] uppercase font-bold text-neutral-400 block mt-0.5">
                    Direct UPI Account
                  </span>
                </div>

                {/* Amount Split */}
                <div className="text-left lg:text-right min-w-[130px]">
                  <p className="text-lg font-black text-[#141414]">
                    ₹{p.companionFee.toLocaleString("en-IN")}
                  </p>
                  <p className="text-[11px] font-bold text-neutral-400">
                    70% share of ₹{p.totalPaidByMember}
                  </p>
                </div>

                {/* 48h Cooling & Escrow Status */}
                <div className="flex items-center justify-between lg:justify-end gap-3 min-w-[180px]">
                  {isPaidOut && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#E6F9D5] text-[#246115] border border-[#246115]/30">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Paid Out
                    </span>
                  )}
                  {isReady && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black bg-[#C6F432] text-[#141414] border border-[#141414]">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Ready to Pay
                    </span>
                  )}
                  {isInHold && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#FFF1C2] text-[#8C6B00] border border-[#8C6B00]/30">
                      <Clock className="w-3.5 h-3.5" /> Hold: {p.hoursRemainingInHold}h left
                    </span>
                  )}
                  {isDisputed && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#FEE2E2] text-[#DC2626] border border-[#DC2626]/30">
                      <AlertTriangle className="w-3.5 h-3.5" /> Dispute Blocked
                    </span>
                  )}

                  <ChevronRight className="w-5 h-5 text-neutral-400" />
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Batch Release Confirmation Modal */}
      {batchModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border-2 border-[#141414] shadow-2xl p-6 max-w-md w-full space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#C6F432] border-2 border-[#141414] flex items-center justify-center shadow-brutal-sm">
              <Send className="w-6 h-6 text-[#141414]" />
            </div>

            <div>
              <h3 className="text-xl font-black text-[#141414]">
                Confirm Batch Host Payout
              </h3>
              <p className="text-xs font-bold text-neutral-600 mt-1">
                You are about to release funds for all bookings that have successfully passed the mandatory 48-hour safety hold with zero disputes.
              </p>
            </div>

            <div className="bg-[#FFF8EE] p-4 rounded-2xl border-2 border-[#141414] space-y-2">
              <div className="flex justify-between text-xs font-bold text-neutral-600">
                <span>Eligible Host Payouts:</span>
                <span className="text-[#141414] font-black">{counts.ready} Host(s)</span>
              </div>
              <div className="flex justify-between text-sm font-black text-[#141414] pt-2 border-t border-neutral-300">
                <span>Total Disbursed:</span>
                <span className="text-lg bg-[#C6F432] px-2 py-0.5 rounded border border-[#141414]">
                  ₹{counts.totalReadyAmount.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setBatchModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl border-2 border-[#141414] bg-white font-bold text-xs uppercase tracking-wider text-neutral-700 hover:bg-neutral-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleBatchRelease}
                disabled={isBatchProcessing}
                className="flex-1 py-2.5 rounded-xl border-2 border-[#141414] bg-[#C6F432] font-black text-xs uppercase tracking-wider text-[#141414] hover:bg-[#b8e82a] shadow-brutal-sm cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {isBatchProcessing ? "Releasing..." : "Confirm & Pay All"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payout Detail Drawer */}
      <PayoutDetailDrawer
        payout={selectedPayout}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onPayoutSuccess={handlePayoutUpdated}
      />
    </div>
  );
}
