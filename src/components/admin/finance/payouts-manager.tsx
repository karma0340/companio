"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  RotateCcw,
  Send,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { StatCard } from "@/components/admin/shared/stat-card";
import { StatusBadge } from "@/components/admin/shared/status-badge";
import type {
  AdminCashoutRow,
  AdminHostPayableRow,
  PayoutsConsoleData,
} from "@/lib/admin/finance-queries";

function formatInr(val: number): string {
  return `₹${Math.round(val).toLocaleString("en-IN")}`;
}

export function PayoutsManager({ data }: { data: PayoutsConsoleData }) {
  const router = useRouter();
  const [tab, setTab] = useState<"payables" | "requests" | "history">("payables");
  const [cashouts, setCashouts] = useState<AdminCashoutRow[]>(data.cashouts);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PENDING" | "SUCCESS" | "FAILED">("ALL");
  const [utrByTx, setUtrByTx] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [autoRunning, setAutoRunning] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const [copiedUpi, setCopiedUpi] = useState<string | null>(null);

  // Manual Send Money Modal State
  const [payModalHost, setPayModalHost] = useState<AdminHostPayableRow | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payUpiId, setPayUpiId] = useState("");
  const [payUtr, setPayUtr] = useState("");
  const [payMethod, setPayMethod] = useState<"UPI_MANUAL" | "IMPS_MANUAL" | "RAZORPAYX">("UPI_MANUAL");
  const [payNotes, setPayNotes] = useState("");
  const [includeLocked, setIncludeLocked] = useState(false);
  const [paySubmitting, setPaySubmitting] = useState(false);

  useEffect(() => {
    setCashouts(data.cashouts);
  }, [data.cashouts]);

  const filteredRequests = useMemo(() => {
    if (statusFilter === "ALL") return cashouts;
    return cashouts.filter((c) => c.status === statusFilter);
  }, [cashouts, statusFilter]);

  const paidHistory = useMemo(
    () => cashouts.filter((c) => c.status === "SUCCESS"),
    [cashouts]
  );

  const pendingTotal = cashouts
    .filter((c) => c.status === "PENDING")
    .reduce((acc, c) => acc + c.amount, 0);
  const settledTotal = cashouts
    .filter((c) => c.status === "SUCCESS")
    .reduce((acc, c) => acc + c.amount, 0);
  const readyNowTotal = data.hostPayables.reduce((acc, h) => acc + h.readyToPayNow, 0);
  const lockedHoldTotal = data.hostPayables.reduce(
    (acc, h) => acc + h.t2HoldAmount + h.escrowUpcoming70,
    0
  );

  function copyText(val: string) {
    if (!val || typeof navigator === "undefined") return;
    navigator.clipboard.writeText(val);
    setCopiedUpi(val);
    setTimeout(() => setCopiedUpi(null), 2000);
  }

  function openPayModal(host: AdminHostPayableRow) {
    const defaultAmt = host.readyToPayNow > 0 ? host.readyToPayNow : host.walletBalance;
    setPayModalHost(host);
    setPayAmount(defaultAmt > 0 ? String(defaultAmt) : "");
    setPayUpiId(host.upiId || "");
    setPayUtr("");
    setPayNotes("");
    setIncludeLocked(host.readyToPayNow <= 0 && host.walletBalance > 0);
    setPayMethod(data.razorpayXConfigured ? "RAZORPAYX" : "UPI_MANUAL");
  }

  async function runAutoBatch() {
    setAutoRunning(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/payouts/auto-batch", { method: "POST" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setBanner({ type: "err", msg: json.error || "Auto-payout run failed." });
        return;
      }
      setBanner({ type: "ok", msg: json.message });
      router.refresh();
    } catch {
      setBanner({ type: "err", msg: "Network error during automated payout check." });
    } finally {
      setAutoRunning(false);
    }
  }

  async function submitManualPay(e: React.FormEvent) {
    e.preventDefault();
    if (!payModalHost) return;
    setPaySubmitting(true);
    setBanner(null);

    try {
      const res = await fetch("/api/admin/payouts/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: payModalHost.userId,
          amount: Number(payAmount),
          upiId: payUpiId.trim(),
          utr: payUtr.trim(),
          method: payMethod,
          includeLockedBalance: includeLocked,
          notes: payNotes.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setBanner({ type: "err", msg: json.error || "Failed to process payout." });
        return;
      }
      setBanner({ type: "ok", msg: json.message });
      setPayModalHost(null);
      router.refresh();
    } catch {
      setBanner({ type: "err", msg: "Network error while sending payout." });
    } finally {
      setPaySubmitting(false);
    }
  }

  async function runAction(
    cashout: AdminCashoutRow,
    action: "mark_settled" | "dispatch_razorpayx" | "reject_recredit"
  ) {
    setBusyId(cashout.id + action);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/payouts/${cashout.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          utr: utrByTx[cashout.id] || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setBanner({ type: "err", msg: json.error || "Payout action failed." });
        return;
      }
      setCashouts((prev) =>
        prev.map((row) => {
          if (row.id !== cashout.id) return row;
          if (action === "mark_settled") {
            return {
              ...row,
              status: "SUCCESS",
              gatewayTransactionId: utrByTx[cashout.id] || row.gatewayTransactionId || "Settled",
            };
          }
          if (action === "reject_recredit") {
            return { ...row, status: "FAILED", failureReason: "Rejected & returned to wallet" };
          }
          return row;
        })
      );
      setBanner({ type: "ok", msg: json.message });
      router.refresh();
    } catch {
      setBanner({ type: "err", msg: "Network error while processing cashout." });
    } finally {
      setBusyId(null);
    }
  }

  const upiDeepLink =
    payModalHost && payUpiId && Number(payAmount) > 0
      ? `upi://pay?pa=${encodeURIComponent(payUpiId.trim())}&pn=${encodeURIComponent(
          payModalHost.hostName
        )}&am=${Number(payAmount).toFixed(2)}&cu=INR&tn=${encodeURIComponent("Meetzy Club Host Payout")}`
      : "";

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 rounded-xl sm:rounded-2xl border-2 border-[#141414] bg-white p-3.5 sm:p-5 shadow-[2.5px_2.5px_0_#141414] lg:flex-row lg:items-center">
        <div>
          <h1 className="font-display text-lg sm:text-2xl font-black text-[#141414]">
            Host Payouts (70%)
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm font-medium text-[#5C5954]">
            See how much each host earned (70%), their exact UPI ID, and send payouts automatically or with 1 tap.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex overflow-x-auto rounded-xl border-2 border-[#141414] bg-[#FFF8EE] p-1">
            <button
              type="button"
              onClick={() => setTab("payables")}
              className={`rounded-lg px-3 py-1.5 text-xs font-black whitespace-nowrap ${
                tab === "payables" ? "bg-[#C6F432] shadow-[1.5px_1.5px_0_#141414]" : "text-[#5C5954]"
              }`}
            >
              Who to Pay ({data.hostPayables.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("requests")}
              className={`rounded-lg px-3 py-1.5 text-xs font-black whitespace-nowrap ${
                tab === "requests" ? "bg-[#FFD23F] shadow-[1.5px_1.5px_0_#141414]" : "text-[#5C5954]"
              }`}
            >
              Requests ({cashouts.filter((c) => c.status === "PENDING").length})
            </button>
            <button
              type="button"
              onClick={() => setTab("history")}
              className={`rounded-lg px-3 py-1.5 text-xs font-black whitespace-nowrap ${
                tab === "history" ? "bg-[#E8DEFF] shadow-[1.5px_1.5px_0_#141414]" : "text-[#5C5954]"
              }`}
            >
              Paid ({paidHistory.length})
            </button>
          </div>

          <button
            type="button"
            disabled={autoRunning}
            onClick={runAutoBatch}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#141414] bg-[#C6F432] px-3 py-1.5 text-xs font-black text-[#141414] shadow-[2px_2px_0_#141414] hover:bg-[#FFD23F] disabled:opacity-60 cursor-pointer"
          >
            {autoRunning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5" />}
            {data.razorpayXConfigured ? "Auto-Pay Ready Hosts" : "Check Ready Queue"}
          </button>

          <a
            href="/api/admin/export?type=payouts"
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#141414] bg-white px-3 py-1.5 text-xs font-black text-[#141414] shadow-[2px_2px_0_#141414] hover:bg-[#FFF8EE]"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </a>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          label="Ready to Pay Now"
          value={formatInr(readyNowTotal)}
          sublabel="Cleared 48h T+2 hold"
          surface="lime"
          badgeText={data.razorpayXConfigured ? "AUTO UPI" : "READY"}
          badgeTone="green"
        />
        <StatCard
          label="Locked / Upcoming"
          value={formatInr(lockedHoldTotal)}
          sublabel="Active meetups + 48h hold"
          surface="sunny"
          badgeText="HOLD"
          badgeTone="amber"
        />
        <StatCard
          label="Requests Waiting"
          value={formatInr(pendingTotal)}
          sublabel={`${cashouts.filter((c) => c.status === "PENDING").length} host requests`}
          surface="white"
        />
        <StatCard
          label="Total Paid Out"
          value={formatInr(settledTotal)}
          sublabel={`${paidHistory.length} completed payouts`}
          surface="lavender"
        />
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

      {/* TAB 1: WHO TO PAY (PER-PERSON PAYABLE LEDGER) */}
      {tab === "payables" && (
        <div className="rounded-2xl border-2 border-[#141414] bg-white shadow-[3px_3px_0_#141414] overflow-hidden">
          {data.hostPayables.length === 0 ? (
            <div className="p-10 text-center text-xs font-bold text-[#5C5954]">
              No hosts have bookings or wallet balances yet.
            </div>
          ) : (
            <>
              {/* Mobile Cards (< md) */}
              <div className="divide-y divide-[#141414]/15 md:hidden">
                {data.hostPayables.map((h) => (
                  <div key={h.userId} className="p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-sm text-[#141414]">{h.hostName}</div>
                        <div className="text-[11px] text-[#5C5954]">
                          {h.cityName} {h.hostPhone ? `· ${h.hostPhone}` : ""}
                        </div>
                        <button
                          type="button"
                          onClick={() => h.upiId && copyText(h.upiId)}
                          className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#166534]"
                        >
                          <span>{h.upiId || "No UPI set"}</span>
                          {h.upiId &&
                            (copiedUpi === h.upiId ? (
                              <Check className="h-3 w-3" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            ))}
                        </button>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] font-black uppercase text-[#5C5954]">Ready Now</div>
                        <div className="font-mono text-base font-black text-[#166534]">
                          {formatInr(h.readyToPayNow)}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-[#141414]/15 bg-[#FFF8EE] p-2 font-mono text-[10px]">
                      <div>
                        <div className="text-[#5C5954]">Bookings</div>
                        <div className="font-bold">{formatInr(h.totalBookingVolume100)}</div>
                      </div>
                      <div>
                        <div className="text-[#5C5954]">Host 70%</div>
                        <div className="font-bold text-[#166534]">{formatInr(h.hostShare70Total)}</div>
                      </div>
                      <div>
                        <div className="text-[#5C5954]">Paid</div>
                        <div className="font-bold">{formatInr(h.alreadyPaidOut)}</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-[#5C5954]">
                        48h Hold: {formatInr(h.t2HoldAmount)} | Active: {formatInr(h.escrowUpcoming70)}
                      </span>
                      {h.walletBalance > 0 && (
                        <button
                          type="button"
                          onClick={() => openPayModal(h)}
                          className="rounded-xl border-2 border-[#141414] bg-[#C6F432] px-3 py-1.5 text-xs font-black shadow-[1.5px_1.5px_0_#141414] cursor-pointer"
                        >
                          Pay Now
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b-2 border-[#141414] bg-[#FFF8EE] text-[11px] font-black uppercase tracking-wider text-[#5C5954]">
                      <th className="px-4 py-3">Host &amp; UPI ID</th>
                      <th className="px-4 py-3 text-right">Bookings (100%)</th>
                      <th className="px-4 py-3 text-right">Split (70% / 30%)</th>
                      <th className="px-4 py-3 text-right">Already Paid</th>
                      <th className="px-4 py-3 text-right">Hold / Upcoming</th>
                      <th className="px-4 py-3 text-right">Ready Now</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#141414]/15">
                    {data.hostPayables.map((h) => (
                      <tr key={h.userId} className="hover:bg-[#FFF8EE]/70">
                        <td className="px-4 py-3">
                          <div className="font-bold text-[#141414]">{h.hostName}</div>
                          <div className="text-[11px] text-[#5C5954]">
                            {h.cityName} {h.hostPhone ? `· ${h.hostPhone}` : ""}
                          </div>
                          <button
                            type="button"
                            onClick={() => h.upiId && copyText(h.upiId)}
                            className="mt-0.5 inline-flex items-center gap-1 font-mono text-xs font-bold text-[#166534] hover:underline cursor-pointer"
                          >
                            <span>{h.upiId || "No UPI ID saved"}</span>
                            {h.upiId &&
                              (copiedUpi === h.upiId ? (
                                <Check className="h-3 w-3" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              ))}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                          <div className="font-black text-[#141414]">{formatInr(h.totalBookingVolume100)}</div>
                          <div className="text-[11px] text-[#5C5954]">
                            {h.completedBookingsCount} done · {h.activeBookingsCount} active
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                          <div className="font-bold text-[#166534]">Host: {formatInr(h.hostShare70Total)}</div>
                          <div className="text-[11px] text-[#5C5954]">App: {formatInr(h.platformShare30Total)}</div>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[#141414]">
                          {formatInr(h.alreadyPaidOut)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#5C5954]">
                          <div>48h Hold: {formatInr(h.t2HoldAmount)}</div>
                          <div>Active: {formatInr(h.escrowUpcoming70)}</div>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-black tabular-nums text-[#166534]">
                          {formatInr(h.readyToPayNow)}
                          {h.walletBalance > h.readyToPayNow && (
                            <div className="text-[10px] font-normal text-[#5C5954]">
                              Wallet: {formatInr(h.walletBalance)}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {h.walletBalance > 0 ? (
                            <button
                              type="button"
                              onClick={() => openPayModal(h)}
                              className="inline-flex items-center gap-1 rounded-xl border-2 border-[#141414] bg-[#C6F432] px-3 py-1.5 text-xs font-black text-[#141414] shadow-[1.5px_1.5px_0_#141414] hover:bg-[#FFD23F] cursor-pointer"
                            >
                              <Send className="h-3.5 w-3.5" />
                              Pay Now
                            </button>
                          ) : (
                            <span className="text-xs font-semibold text-[#5C5954]">
                              {h.activeBookingsCount > 0 ? "In Meetup Hold" : "Settled"}
                            </span>
                          )}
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

      {/* TAB 2: WITHDRAWAL REQUESTS */}
      {tab === "requests" && (
        <div className="rounded-2xl border-2 border-[#141414] bg-white shadow-[3px_3px_0_#141414]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#141414] p-4">
            <h3 className="font-display text-base font-black text-[#141414]">
              Withdrawal Requests ({filteredRequests.length})
            </h3>
            <div className="inline-flex rounded-xl border-2 border-[#141414] bg-[#FFF8EE] p-1">
              {(["ALL", "PENDING", "SUCCESS", "FAILED"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatusFilter(s)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-black uppercase ${
                    statusFilter === s ? "bg-[#141414] text-white" : "text-[#5C5954]"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[#141414]/15 md:hidden">
            {filteredRequests.length === 0 ? (
              <div className="px-4 py-10 text-center text-xs font-bold text-[#5C5954]">
                No withdrawal requests found for this status.
              </div>
            ) : (
              filteredRequests.map((c) => (
                <div key={c.id} className="p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm text-[#141414]">{c.hostName}</div>
                      <div className="font-mono text-[11px] text-[#5C5954]">
                        {c.upiId || "No UPI"} {c.hostPhone ? `· ${c.hostPhone}` : ""}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-sm font-black tabular-nums">
                        {formatInr(c.amount)}
                      </div>
                      <StatusBadge status={c.status} />
                    </div>
                  </div>
                  {c.status === "PENDING" && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <input
                        type="text"
                        placeholder="UTR / Reference"
                        value={utrByTx[c.id] || ""}
                        onChange={(e) =>
                          setUtrByTx((prev) => ({ ...prev, [c.id]: e.target.value }))
                        }
                        className="flex-1 min-w-[120px] rounded-lg border border-[#141414] bg-[#FFF8EE] px-2.5 py-1 font-mono text-[11px]"
                      />
                      <button
                        type="button"
                        disabled={Boolean(busyId)}
                        onClick={() => runAction(c, "mark_settled")}
                        className="rounded-lg border-2 border-[#141414] bg-[#C6F432] px-2.5 py-1 text-[11px] font-black"
                      >
                        Mark Paid
                      </button>
                      {data.razorpayXConfigured && (
                        <button
                          type="button"
                          disabled={Boolean(busyId)}
                          onClick={() => runAction(c, "dispatch_razorpayx")}
                          className="rounded-lg border-2 border-[#141414] bg-[#FFD23F] px-2.5 py-1 text-[11px] font-black"
                        >
                          RazorpayX
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={Boolean(busyId)}
                        onClick={() => runAction(c, "reject_recredit")}
                        className="rounded-lg border-2 border-[#141414] bg-[#FFE4E6] px-2.5 py-1 text-[11px] font-extrabold text-[#9F1239]"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b-2 border-[#141414] bg-[#FFF8EE] text-[11px] font-black uppercase tracking-wider text-[#5C5954]">
                  <th className="px-4 py-3">Host &amp; UPI</th>
                  <th className="px-4 py-3">Wallet Hold</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Status / Reference</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141414]/15">
                {filteredRequests.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <Wallet className="h-7 w-7 text-[#5C5954]" />
                        <span className="text-xs font-bold text-[#5C5954]">
                          No withdrawal requests yet. Use the &quot;Who to Pay&quot; tab to pay hosts directly.
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredRequests.map((c) => (
                    <tr key={c.id} className="hover:bg-[#FFF8EE]/70">
                      <td className="px-4 py-3">
                        <div className="font-bold text-[#141414]">{c.hostName}</div>
                        <div className="font-mono text-xs text-[#5C5954]">
                          {c.upiId || "No UPI"} {c.hostPhone ? `| ${c.hostPhone}` : ""}
                        </div>
                        <div className="text-[11px] text-[#5C5954]">
                          {new Date(c.createdAt).toLocaleString("en-IN")}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">
                        <div>Ready: {formatInr(c.withdrawableBalance)}</div>
                        <div className="text-[#5C5954]">48h Hold: {formatInr(c.pendingSettlementBalance)}</div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-black tabular-nums text-[#141414]">
                        {formatInr(c.amount)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={c.status} />
                        <div className="mt-1 font-mono text-[11px] text-[#5C5954]">
                          {c.gatewayTransactionId || "Awaiting ref"}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {c.status === "PENDING" ? (
                          <div className="flex flex-col items-end gap-2">
                            <input
                              type="text"
                              placeholder="Optional UTR / Ref"
                              value={utrByTx[c.id] || ""}
                              onChange={(e) =>
                                setUtrByTx((prev) => ({ ...prev, [c.id]: e.target.value }))
                              }
                              className="w-40 rounded-lg border border-[#141414] bg-[#FFF8EE] px-2 py-1 font-mono text-[11px]"
                            />
                            <div className="flex flex-wrap justify-end gap-1.5">
                              <button
                                type="button"
                                disabled={Boolean(busyId)}
                                onClick={() => runAction(c, "mark_settled")}
                                className="inline-flex items-center gap-1 rounded-lg border-2 border-[#141414] bg-[#C6F432] px-2.5 py-1 text-[11px] font-black text-[#141414]"
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                Mark Paid
                              </button>
                              {data.razorpayXConfigured && (
                                <button
                                  type="button"
                                  disabled={Boolean(busyId)}
                                  onClick={() => runAction(c, "dispatch_razorpayx")}
                                  className="inline-flex items-center gap-1 rounded-lg border-2 border-[#141414] bg-[#FFD23F] px-2.5 py-1 text-[11px] font-black text-[#141414]"
                                >
                                  <Send className="h-3 w-3" />
                                  RazorpayX
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={Boolean(busyId)}
                                onClick={() => runAction(c, "reject_recredit")}
                                className="inline-flex items-center gap-1 rounded-lg border-2 border-[#141414] bg-[#FFE4E6] px-2.5 py-1 text-[11px] font-extrabold text-[#9F1239]"
                              >
                                <RotateCcw className="h-3 w-3" />
                                Reject
                              </button>
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs font-semibold text-[#5C5954]">Done</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: PAID HISTORY */}
      {tab === "history" && (
        <div className="rounded-2xl border-2 border-[#141414] bg-white shadow-[3px_3px_0_#141414] overflow-hidden">
          {paidHistory.length === 0 ? (
            <div className="p-10 text-center text-xs font-bold text-[#5C5954]">
              No completed host payouts recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b-2 border-[#141414] bg-[#FFF8EE] text-[11px] font-black uppercase tracking-wider text-[#5C5954]">
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Host &amp; UPI ID</th>
                    <th className="px-4 py-3">UTR / Ref</th>
                    <th className="px-4 py-3 text-right">Amount Paid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#141414]/15">
                  {paidHistory.map((p) => (
                    <tr key={p.id} className="hover:bg-[#FFF8EE]/70">
                      <td className="px-4 py-3 text-xs text-[#5C5954]">
                        {new Date(p.createdAt).toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-[#141414]">{p.hostName}</div>
                        <div className="font-mono text-xs text-[#166534]">{p.upiId || "—"}</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#141414]">
                        {p.gatewayTransactionId || "—"}
                        {p.notes && <div className="text-[11px] text-[#5C5954]">{p.notes}</div>}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-black tabular-nums text-[#166534]">
                        {formatInr(p.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MANUAL / INSTANT SEND MONEY MODAL */}
      {payModalHost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => !paySubmitting && setPayModalHost(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border-2 border-[#141414] bg-white p-5 shadow-[5px_5px_0_#141414] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-black text-[#141414]">
                  Pay {payModalHost.hostName}
                </h2>
                <p className="text-xs font-medium text-[#5C5954]">
                  Wallet: {formatInr(payModalHost.walletBalance)} · Ready: {formatInr(payModalHost.readyToPayNow)} · 48h Hold: {formatInr(payModalHost.t2HoldAmount)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayModalHost(null)}
                className="rounded-lg border-2 border-[#141414] bg-[#FFF8EE] p-1 hover:bg-[#FFE4E6] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={submitManualPay} className="space-y-3 text-xs">
              <div>
                <label className="block font-black uppercase text-[#141414] mb-1">Host UPI ID</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={payUpiId}
                    onChange={(e) => setPayUpiId(e.target.value)}
                    placeholder="host@ybl"
                    className="flex-1 rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-2 font-mono font-bold"
                  />
                  {payUpiId && (
                    <button
                      type="button"
                      onClick={() => copyText(payUpiId)}
                      className="rounded-xl border-2 border-[#141414] bg-white px-3 py-2 font-black"
                    >
                      {copiedUpi === payUpiId ? "Copied" : "Copy"}
                    </button>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-black uppercase text-[#141414]">Amount (₹)</label>
                  <div className="flex gap-2">
                    {payModalHost.readyToPayNow > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setPayAmount(String(payModalHost.readyToPayNow));
                          setIncludeLocked(false);
                        }}
                        className="underline font-bold text-[#166534]"
                      >
                        Ready ({formatInr(payModalHost.readyToPayNow)})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setPayAmount(String(payModalHost.walletBalance));
                        setIncludeLocked(true);
                      }}
                      className="underline font-bold text-[#141414]"
                    >
                      All ({formatInr(payModalHost.walletBalance)})
                    </button>
                  </div>
                </div>
                <input
                  type="number"
                  step="0.01"
                  min={1}
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-2 font-mono text-sm font-black"
                />
              </div>

              {payModalHost.t2HoldAmount > 0 && (
                <label className="flex items-center gap-2 rounded-xl border border-[#141414]/25 bg-[#FEF3C7]/60 p-2.5 cursor-pointer font-bold">
                  <input
                    type="checkbox"
                    checked={includeLocked}
                    onChange={(e) => setIncludeLocked(e.target.checked)}
                    className="h-4 w-4 accent-[#141414]"
                  />
                  <span>Override 48h T+2 hold for early payout</span>
                </label>
              )}

              <div>
                <label className="block font-black uppercase text-[#141414] mb-1">Payout Method</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as any)}
                  className="w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-2 font-bold"
                >
                  {data.razorpayXConfigured && (
                    <option value="RAZORPAYX">Auto Transfer via RazorpayX</option>
                  )}
                  <option value="UPI_MANUAL">Manual UPI App (GPay / PhonePe / Paytm)</option>
                  <option value="IMPS_MANUAL">Manual IMPS / Bank Transfer</option>
                </select>
              </div>

              {upiDeepLink && payMethod === "UPI_MANUAL" && (
                <a
                  href={upiDeepLink}
                  className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#141414] bg-[#FFD23F] px-3 py-2 font-black text-[#141414]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open UPI App to Pay {formatInr(Number(payAmount))}
                </a>
              )}

              {payMethod !== "RAZORPAYX" && (
                <div>
                  <label className="block font-black uppercase text-[#141414] mb-1">
                    UTR / Bank Reference #
                  </label>
                  <input
                    type="text"
                    required
                    value={payUtr}
                    onChange={(e) => setPayUtr(e.target.value)}
                    placeholder="Enter 12-digit UTR after transferring"
                    className="w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-2 font-mono font-bold"
                  />
                </div>
              )}

              <div>
                <label className="block font-black uppercase text-[#141414] mb-1">Note (Optional)</label>
                <input
                  type="text"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  placeholder="e.g. Weekly settlement"
                  className="w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-2 font-semibold"
                />
              </div>

              <button
                type="submit"
                disabled={paySubmitting}
                className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-[#141414] bg-[#C6F432] py-2.5 font-display text-sm font-black text-[#141414] shadow-[2.5px_2.5px_0_#141414] hover:bg-[#FFD23F] disabled:opacity-50 cursor-pointer"
              >
                {paySubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                {payMethod === "RAZORPAYX" ? "Send Instant Payout" : "Confirm Paid & Deduct Wallet"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
