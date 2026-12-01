"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, RotateCcw, Send, Wallet } from "lucide-react";
import { StatCard } from "@/components/admin/shared/stat-card";
import { StatusBadge } from "@/components/admin/shared/status-badge";
import type { AdminCashoutRow, PayoutsConsoleData } from "@/lib/admin/finance-queries";

function formatInr(val: number): string {
  return `₹${Math.round(val).toLocaleString("en-IN")}`;
}

export function PayoutsManager({ data }: { data: PayoutsConsoleData }) {
  const router = useRouter();
  const [tab, setTab] = useState<"requests" | "wallets">("requests");
  const [cashouts, setCashouts] = useState<AdminCashoutRow[]>(data.cashouts);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PENDING" | "SUCCESS" | "FAILED">("ALL");
  const [utrByTx, setUtrByTx] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  useEffect(() => {
    setCashouts(data.cashouts);
  }, [data.cashouts]);

  const filtered = useMemo(() => {
    if (statusFilter === "ALL") return cashouts;
    return cashouts.filter((c) => c.status === statusFilter);
  }, [cashouts, statusFilter]);

  const pendingTotal = cashouts
    .filter((c) => c.status === "PENDING")
    .reduce((acc, c) => acc + c.amount, 0);
  const pendingCount = cashouts.filter((c) => c.status === "PENDING").length;
  const settledTotal = cashouts
    .filter((c) => c.status === "SUCCESS")
    .reduce((acc, c) => acc + c.amount, 0);
  const totalHostWalletHeld = data.hostWallets.reduce((acc, w) => acc + w.walletBalance, 0);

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

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col justify-between gap-3 rounded-xl sm:rounded-2xl border-2 border-[#141414] bg-white p-3.5 sm:p-5 shadow-[2.5px_2.5px_0_#141414] md:flex-row md:items-center">
        <div>
          <h1 className="font-display text-lg sm:text-2xl font-black text-[#141414]">
            Payouts
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm font-medium text-[#5C5954]">
            Send UPI payouts to hosts and check 48-hour hold balances.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border-2 border-[#141414] bg-[#FFF8EE] p-1">
            <button
              type="button"
              onClick={() => setTab("requests")}
              className={`rounded-lg px-3 py-1.5 text-xs font-black whitespace-nowrap ${
                tab === "requests" ? "bg-[#C6F432] shadow-[1.5px_1.5px_0_#141414]" : "text-[#5C5954]"
              }`}
            >
              Requests ({cashouts.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("wallets")}
              className={`rounded-lg px-3 py-1.5 text-xs font-black whitespace-nowrap ${
                tab === "wallets" ? "bg-[#FFD23F] shadow-[1.5px_1.5px_0_#141414]" : "text-[#5C5954]"
              }`}
            >
              Host Wallets ({data.hostWallets.length})
            </button>
          </div>
          <StatusBadge
            status={data.razorpayXConfigured ? "ACTIVE" : "PENDING"}
            label={data.razorpayXConfigured ? "Auto UPI" : "Manual UPI"}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          label="Waiting Payouts"
          value={formatInr(pendingTotal)}
          sublabel={`${pendingCount} waiting`}
          surface="sunny"
          badgeText="PENDING"
          badgeTone="amber"
        />
        <StatCard
          label="Paid Out"
          value={formatInr(settledTotal)}
          surface="lime"
          badgeText="PAID"
          badgeTone="green"
        />
        <StatCard
          label="Host Wallet Totals"
          value={formatInr(totalHostWalletHeld)}
          sublabel={`${data.hostWallets.length} hosts have balance`}
          surface="white"
        />
        <StatCard
          label="Hold Time"
          value="48 Hours"
          sublabel="Before host can withdraw"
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

      {tab === "requests" ? (
        <div className="rounded-2xl border-2 border-[#141414] bg-white shadow-[3px_3px_0_#141414]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#141414] p-4">
            <h3 className="font-display text-base font-black text-[#141414]">
              Withdrawal Requests ({filtered.length})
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

          {/* Mobile Cards (< md) */}
          <div className="divide-y divide-[#141414]/15 md:hidden">
            {filtered.length === 0 ? (
              <div className="px-4 py-10 text-center text-xs font-bold text-[#5C5954]">
                No cashout requests found for this status.
              </div>
            ) : (
              filtered.map((c) => (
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
                  <div className="flex items-center justify-between text-[11px] font-mono bg-[#FFF8EE] rounded-lg px-2.5 py-1.5 border border-[#141414]/15">
                    <span>Avail: {formatInr(c.withdrawableBalance)}</span>
                    <span className="text-[#5C5954]">48h Hold: {formatInr(c.pendingSettlementBalance)}</span>
                  </div>
                  {c.status === "PENDING" && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <input
                        type="text"
                        placeholder="Optional UTR / Ref"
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

          {/* Desktop Table (md+) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b-2 border-[#141414] bg-[#FFF8EE] text-[11px] font-black uppercase tracking-wider text-[#5C5954]">
                  <th className="px-4 py-3">Host & UPI</th>
                  <th className="px-4 py-3">Wallet Hold</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Status / Reference</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141414]/15">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <Wallet className="h-7 w-7 text-[#5C5954]" />
                        <span className="text-xs font-bold text-[#5C5954]">
                          No payout requests yet. Check the Host Wallets tab to see host balances.
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((c) => (
                    <tr key={c.id} className="hover:bg-[#FFF8EE]/70">
                      <td className="px-4 py-3">
                        <div className="font-bold text-[#141414]">{c.hostName}</div>
                        <div className="font-mono text-xs text-[#5C5954]">
                          {c.upiId || "No UPI"} {c.hostPhone ? `| ${c.hostPhone}` : ""}
                        </div>
                        <div className="text-[11px] text-[#5C5954]">
                          {new Date(c.createdAt).toLocaleString("en-IN", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">
                        <div>Can Withdraw: {formatInr(c.withdrawableBalance)}</div>
                        <div className="text-[#5C5954]">
                          48h Hold: {formatInr(c.pendingSettlementBalance)}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-black tabular-nums text-[#141414]">
                        {formatInr(c.amount)}
                        <div className="text-[11px] font-normal text-[#5C5954]">{c.gateway}</div>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={c.status} />
                        <div className="mt-1 font-mono text-[11px] text-[#5C5954]">
                          {c.gatewayTransactionId || "Awaiting ref"}
                        </div>
                        {c.failureReason && (
                          <div className="mt-0.5 text-[11px] font-semibold text-[#9F1239]">
                            {c.failureReason}
                          </div>
                        )}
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
                                {busyId === c.id + "mark_settled" ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="h-3 w-3" />
                                )}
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
      ) : (
        <div className="rounded-2xl border-2 border-[#141414] bg-white shadow-[3px_3px_0_#141414] overflow-hidden">
          {data.hostWallets.length === 0 ? (
            <div className="p-10 text-center text-xs font-bold text-[#5C5954]">
              No hosts currently hold a wallet balance.
            </div>
          ) : (
            <>
              <div className="divide-y divide-[#141414]/15 md:hidden">
                {data.hostWallets.map((w) => (
                  <div key={w.userId} className="p-3.5 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-sm">{w.hostName}</div>
                        <div className="font-mono text-[11px] text-[#5C5954]">
                          {w.cityName} · {w.upiId || "No UPI"}
                        </div>
                      </div>
                      <div className="font-mono text-sm font-black">{formatInr(w.walletBalance)}</div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono bg-[#FFF8EE] rounded-lg px-2.5 py-1.5 border border-[#141414]/15">
                      <span className="text-[#166534] font-bold">
                        Withdrawable: {formatInr(w.withdrawableBalance)}
                      </span>
                      <span className="text-[#5C5954]">
                        Hold: {formatInr(w.pendingSettlementBalance)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b-2 border-[#141414] bg-[#FFF8EE] text-[11px] font-black uppercase tracking-wider text-[#5C5954]">
                      <th className="px-4 py-3">Host</th>
                      <th className="px-4 py-3">UPI ID</th>
                      <th className="px-4 py-3 text-right">Total Balance</th>
                      <th className="px-4 py-3 text-right">Can Withdraw</th>
                      <th className="px-4 py-3 text-right">48h Hold</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#141414]/15">
                    {data.hostWallets.map((w) => (
                      <tr key={w.userId} className="hover:bg-[#FFF8EE]/70">
                        <td className="px-4 py-3">
                          <div className="font-bold">{w.hostName}</div>
                          <div className="text-xs text-[#5C5954]">{w.cityName}</div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs">{w.upiId || "Not set"}</td>
                        <td className="px-4 py-3 text-right font-mono font-black tabular-nums">
                          {formatInr(w.walletBalance)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-[#166534] tabular-nums">
                          {formatInr(w.withdrawableBalance)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-[#5C5954] tabular-nums">
                          {formatInr(w.pendingSettlementBalance)}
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
