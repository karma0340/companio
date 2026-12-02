"use client";

import React, { useMemo, useState } from "react";
import { CreditCard, Download, Eye, Search } from "lucide-react";
import { StatCard } from "@/components/admin/shared/stat-card";
import { StatusBadge } from "@/components/admin/shared/status-badge";
import { DetailDrawer } from "@/components/admin/shared/detail-drawer";
import type { AdminTransactionRow, TransactionsLedgerData } from "@/lib/admin/finance-queries";

function formatInr(val: number): string {
  return `₹${Math.round(val).toLocaleString("en-IN")}`;
}

const TX_LABELS: Record<string, string> = {
  ESCROW_DEPOSIT: "Booking Paid (70/30)",
  HOST_REGISTRATION: "Host Reg (100% App)",
  PASS_PURCHASE: "Pass Sale (100% App)",
  COIN_TOPUP: "Chat Coins (100% App)",
  CANCELLATION_PENALTY: "Penalty (100% App)",
  WALLET_CASHOUT: "Payout to Host UPI",
  HOST_PAYOUT: "Host Wallet Credit (70%)",
  PLATFORM_FEE: "App Fee Release (30%)",
};

export function TransactionsLedger({ data }: { data: TransactionsLedgerData }) {
  const [tab, setTab] = useState<"transactions" | "passes" | "coins">("transactions");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [modeFilter, setModeFilter] = useState<"ALL" | "LIVE" | "TEST">("ALL");
  const [selectedTx, setSelectedTx] = useState<AdminTransactionRow | null>(null);

  const filteredTx = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.transactions.filter((t) => {
      if (typeFilter !== "ALL" && t.type !== typeFilter) return false;
      if (modeFilter === "LIVE" && t.isTest) return false;
      if (modeFilter === "TEST" && !t.isTest) return false;
      if (!q) return true;
      return (
        t.userName.toLowerCase().includes(q) ||
        (t.bookingNumber || "").toLowerCase().includes(q) ||
        (t.gatewayTransactionId || "").toLowerCase().includes(q) ||
        (t.recipientUpiId || "").toLowerCase().includes(q) ||
        (t.notes || "").toLowerCase().includes(q)
      );
    });
  }, [data.transactions, search, typeFilter, modeFilter]);

  const directAppRevenue =
    data.summary.hostRegistrationsIn +
    data.summary.passesIn +
    data.summary.coinTopupsIn +
    data.summary.penaltiesIn;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col justify-between gap-3 rounded-xl sm:rounded-2xl border-2 border-[#141414] bg-white p-3.5 sm:p-5 shadow-[2.5px_2.5px_0_#141414] md:flex-row md:items-center">
        <div>
          <h1 className="font-display text-lg sm:text-2xl font-black text-[#141414]">
            Payments &amp; Passes
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm font-medium text-[#5C5954]">
            Every rupee received, 70/30 booking splits, 100% app sales, and host payouts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex overflow-x-auto rounded-xl border-2 border-[#141414] bg-[#FFF8EE] p-1">
            {(["transactions", "passes", "coins"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-black capitalize whitespace-nowrap ${
                  tab === t ? "bg-[#C6F432] text-[#141414] shadow-[1.5px_1.5px_0_#141414]" : "text-[#5C5954]"
                }`}
              >
                {t === "transactions"
                  ? `Payments (${data.transactions.length})`
                  : t === "passes"
                  ? `Passes (${data.passes.length})`
                  : `Coins (${data.coinTxs.length})`}
              </button>
            ))}
          </div>

          <a
            href={`/api/admin/export?type=transactions${modeFilter === "ALL" ? "&test=1" : ""}`}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#141414] bg-white px-3 py-1.5 text-xs font-black text-[#141414] shadow-[2px_2px_0_#141414] hover:bg-[#FFD23F]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </a>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          label="Total Money In"
          value={formatInr(data.summary.totalCashIn)}
          sublabel={`${data.transactions.length} rows`}
          surface="lime"
        />
        <StatCard
          label="Bookings (70/30)"
          value={formatInr(data.summary.bookingEscrowIn)}
          sublabel="Escrow deposits"
          surface="sunny"
        />
        <StatCard
          label="100% App Income"
          value={formatInr(directAppRevenue)}
          sublabel={`Reg ${formatInr(data.summary.hostRegistrationsIn)} | Coins ${formatInr(data.summary.coinTopupsIn)} | Pass ${formatInr(data.summary.passesIn)}`}
          surface="white"
        />
        <StatCard
          label="Paid Out to Hosts"
          value={formatInr(data.summary.payoutsOut)}
          sublabel={`${data.chatUnlocksCount} chat unlocks`}
          surface="lavender"
        />
      </div>

      {tab === "transactions" && (
        <div className="rounded-2xl border-2 border-[#141414] bg-white shadow-[3px_3px_0_#141414]">
          <div className="flex flex-col gap-3 border-b-2 border-[#141414] p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 lg:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C5954]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search user, booking #, UTR, UPI ID..."
                className="w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] py-2 pl-9 pr-3 text-xs font-semibold focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border-2 border-[#141414] bg-[#FFF8EE] p-1">
                {(["ALL", "LIVE", "TEST"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setModeFilter(m)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-black uppercase ${
                      modeFilter === m ? "bg-[#141414] text-white" : "text-[#5C5954]"
                    }`}
                  >
                    {m === "ALL" ? "All" : m === "LIVE" ? "Live Only" : `Test (${data.summary.testTransactionsCount})`}
                  </button>
                ))}
              </div>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-1.5 text-xs font-bold focus:outline-none"
              >
                <option value="ALL">All Types</option>
                <option value="ESCROW_DEPOSIT">Booking Payment (70/30)</option>
                <option value="HOST_REGISTRATION">Host Registration (100% App)</option>
                <option value="COIN_TOPUP">Chat Coin Top-Up (100% App)</option>
                <option value="PASS_PURCHASE">Pass Purchase (100% App)</option>
                <option value="WALLET_CASHOUT">Host UPI Payout</option>
                <option value="HOST_PAYOUT">Host Wallet Credit (70%)</option>
                <option value="PLATFORM_FEE">App Fee Release (30%)</option>
                <option value="CANCELLATION_PENALTY">Cancellation Penalty</option>
              </select>
            </div>
          </div>

          {/* Mobile Cards (< md) */}
          <div className="divide-y divide-[#141414]/15 md:hidden">
            {filteredTx.length === 0 ? (
              <div className="px-4 py-10 text-center text-xs font-semibold text-[#5C5954]">
                No payment transactions recorded matching filters.
              </div>
            ) : (
              filteredTx.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setSelectedTx(t)}
                  className="p-3.5 space-y-1.5 cursor-pointer hover:bg-[#FFF8EE]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-sm text-[#141414] truncate">{t.userName}</span>
                        {t.isTest && (
                          <span className="rounded bg-[#FEF3C7] border border-[#141414] px-1 text-[9px] font-black uppercase">
                            TEST
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[11px] font-bold text-[#5C5954]">
                        {TX_LABELS[t.type] || t.type} · {t.gateway}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-sm font-black tabular-nums">
                        {formatInr(t.amount)}
                      </div>
                      <StatusBadge status={t.status} />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#5C5954]">
                    <span className="truncate">
                      {t.gatewayTransactionId || t.recipientUpiId || "—"} {t.bookingNumber ? `| ${t.bookingNumber}` : ""}
                    </span>
                    <span className="text-[10px] font-bold text-[#141414] shrink-0">Details →</span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b-2 border-[#141414] bg-[#FFF8EE] text-[11px] font-black uppercase tracking-wider text-[#5C5954]">
                  <th className="px-4 py-3">Date &amp; User</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Gateway / Ref / UPI</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141414]/15">
                {filteredTx.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-xs font-semibold text-[#5C5954]">
                      <CreditCard className="mx-auto mb-2 h-7 w-7" />
                      No payment transactions recorded matching filters.
                    </td>
                  </tr>
                ) : (
                  filteredTx.map((t) => (
                    <tr key={t.id} className="hover:bg-[#FFF8EE]/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-[#141414]">{t.userName}</span>
                          {t.isTest && (
                            <span className="rounded bg-[#FEF3C7] border border-[#141414] px-1 py-0.2 text-[9px] font-black uppercase">
                              TEST
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#5C5954]">
                          {new Date(t.createdAt).toLocaleString("en-IN")}
                          {t.bookingNumber ? ` | ${t.bookingNumber}` : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-xs font-black text-[#141414]">
                          {TX_LABELS[t.type] || t.type}
                        </div>
                        {t.notes && (
                          <div className="text-[11px] text-[#5C5954] max-w-[240px] truncate">
                            {t.notes}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-xs font-bold text-[#141414]">{t.gateway}</div>
                        <div className="font-mono text-[11px] text-[#5C5954]">
                          {t.gatewayTransactionId || "—"}
                        </div>
                        {t.recipientUpiId && (
                          <div className="font-mono text-[10px] font-bold text-[#166534]">
                            UPI: {t.recipientUpiId}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#141414]">
                        <div className="font-black">{formatInr(t.amount)}</div>
                        {t.type === "ESCROW_DEPOSIT" && (
                          <div className="text-[10px] text-[#5C5954]">
                            Host: {formatInr(t.netAmount)} | App: {formatInr(t.feeAmount)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={t.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedTx(t)}
                          className="inline-flex items-center gap-1 rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-2.5 py-1 text-xs font-bold hover:bg-[#C6F432]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "passes" && (
        <div className="rounded-2xl border-2 border-[#141414] bg-white shadow-[3px_3px_0_#141414] overflow-hidden">
          <div className="divide-y divide-[#141414]/15 md:hidden">
            {data.passes.map((p) => (
              <div key={p.id} className="p-3.5 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm">{p.userName}</div>
                    <div className="font-mono text-[11px] text-[#5C5954]">
                      {p.tier} {p.userPhone ? `· ${p.userPhone}` : ""}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-sm font-black">{formatInr(p.pricePaid)}</div>
                    <StatusBadge status={p.status} />
                  </div>
                </div>
                <div className="text-[11px] font-mono text-[#5C5954]">
                  {p.razorpayPaymentId || "No ref"}{" "}
                  {p.validUntil ? `· Valid till ${new Date(p.validUntil).toLocaleDateString("en-IN")}` : ""}
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b-2 border-[#141414] bg-[#FFF8EE] text-[11px] font-black uppercase tracking-wider text-[#5C5954]">
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Tier</th>
                  <th className="px-4 py-3">Payment ID</th>
                  <th className="px-4 py-3 text-right">Paid</th>
                  <th className="px-4 py-3">Status / Validity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141414]/15">
                {data.passes.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3">
                      <div className="font-bold">{p.userName}</div>
                      <div className="font-mono text-xs text-[#5C5954]">{p.userPhone || ""}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-black">{p.tier}</td>
                    <td className="px-4 py-3 font-mono text-xs text-[#5C5954]">
                      {p.razorpayPaymentId || "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-black tabular-nums">
                      {formatInr(p.pricePaid)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={p.status} />
                      {p.validUntil && (
                        <div className="mt-0.5 text-[11px] text-[#5C5954]">
                          Until {new Date(p.validUntil).toLocaleDateString("en-IN")}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "coins" && (
        <div className="rounded-2xl border-2 border-[#141414] bg-white shadow-[3px_3px_0_#141414] overflow-hidden">
          <div className="divide-y divide-[#141414]/15 md:hidden">
            {data.coinTxs.map((c) => (
              <div key={c.id} className="p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-sm truncate">{c.userName}</div>
                  <div className="text-[11px] text-[#5C5954] truncate">{c.description || c.type}</div>
                </div>
                <div className="text-right font-mono shrink-0">
                  <div
                    className={`text-sm font-black ${
                      c.amount >= 0 ? "text-[#166534]" : "text-[#9F1239]"
                    }`}
                  >
                    {c.amount >= 0 ? `+${c.amount}` : c.amount}
                  </div>
                  <div className="text-[10px] text-[#5C5954]">Bal: {c.balanceAfter}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b-2 border-[#141414] bg-[#FFF8EE] text-[11px] font-black uppercase tracking-wider text-[#5C5954]">
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3 text-right">Coins</th>
                  <th className="px-4 py-3 text-right">Balance After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141414]/15">
                {data.coinTxs.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-bold">{c.userName}</td>
                    <td className="px-4 py-3 font-mono text-xs font-bold">{c.type}</td>
                    <td className="px-4 py-3 text-xs text-[#5C5954]">{c.description || "—"}</td>
                    <td
                      className={`px-4 py-3 text-right font-mono font-black tabular-nums ${
                        c.amount >= 0 ? "text-[#166534]" : "text-[#9F1239]"
                      }`}
                    >
                      {c.amount >= 0 ? `+${c.amount}` : c.amount}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">
                      {c.balanceAfter}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <DetailDrawer
        open={Boolean(selectedTx)}
        onClose={() => setSelectedTx(null)}
        title={`Payment Details`}
        subtitle={selectedTx?.type || ""}
      >
        {selectedTx && (
          <div className="space-y-4">
            <div className="rounded-2xl border-2 border-[#141414] bg-white p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#5C5954]">Status</span>
                <StatusBadge status={selectedTx.status} />
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#5C5954]">User</span>
                <span className="font-black">{selectedTx.userName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#5C5954]">Amount</span>
                <span className="font-mono font-black">{formatInr(selectedTx.amount)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#5C5954]">Fee</span>
                <span className="font-mono">{formatInr(selectedTx.feeAmount)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#5C5954]">Net Amount</span>
                <span className="font-mono font-black">{formatInr(selectedTx.netAmount)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#5C5954]">Gateway</span>
                <span className="font-mono font-bold">{selectedTx.gateway}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#5C5954]">Reference</span>
                <span className="font-mono break-all text-right">
                  {selectedTx.gatewayTransactionId || "—"}
                </span>
              </div>
              {selectedTx.bookingNumber && (
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#5C5954]">Booking</span>
                  <span className="font-mono font-bold">{selectedTx.bookingNumber}</span>
                </div>
              )}
              {selectedTx.recipientUpiId && (
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#5C5954]">UPI ID</span>
                  <span className="font-mono">{selectedTx.recipientUpiId}</span>
                </div>
              )}
              {selectedTx.notes && (
                <div className="flex items-start justify-between gap-2">
                  <span className="font-bold text-[#5C5954]">Notes</span>
                  <span className="text-right font-semibold text-[#141414]">{selectedTx.notes}</span>
                </div>
              )}
              {selectedTx.isTest && (
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#5C5954]">Environment</span>
                  <span className="rounded bg-[#FEF3C7] border border-[#141414] px-1.5 py-0.5 text-[10px] font-black uppercase">
                    Test / Mock Payment
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#5C5954]">Date</span>
                <span>{new Date(selectedTx.createdAt).toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}
