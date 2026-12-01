"use client";

import React, { useMemo, useState } from "react";
import { CreditCard, Search } from "lucide-react";
import { StatCard } from "@/components/admin/shared/stat-card";
import { StatusBadge } from "@/components/admin/shared/status-badge";
import type { TransactionsLedgerData } from "@/lib/admin/finance-queries";

function formatInr(val: number): string {
  return `₹${Math.round(val).toLocaleString("en-IN")}`;
}

export function TransactionsLedger({ data }: { data: TransactionsLedgerData }) {
  const [tab, setTab] = useState<"transactions" | "passes" | "coins">("transactions");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");

  const filteredTx = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.transactions.filter((t) => {
      if (typeFilter !== "ALL" && t.type !== typeFilter) return false;
      if (!q) return true;
      return (
        t.userName.toLowerCase().includes(q) ||
        (t.bookingNumber || "").toLowerCase().includes(q) ||
        (t.gatewayTransactionId || "").toLowerCase().includes(q) ||
        (t.recipientUpiId || "").toLowerCase().includes(q)
      );
    });
  }, [data.transactions, search, typeFilter]);

  const activePassTotal = data.passes
    .filter((p) => p.status === "ACTIVE")
    .reduce((acc, p) => acc + p.pricePaid, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border-2 border-[#141414] bg-white p-5 shadow-[3px_3px_0_#141414] md:flex-row md:items-center">
        <div>
          <h1 className="font-display text-2xl font-black text-[#141414]">
            Transactions, Passes & Coins
          </h1>
          <p className="mt-0.5 text-sm font-medium text-[#5C5954]">
            Read-only financial ledger covering Razorpay deposits, host payouts, membership passes, and coin grants.
          </p>
        </div>

        <div className="inline-flex rounded-xl border-2 border-[#141414] bg-[#FFF8EE] p-1">
          {(["transactions", "passes", "coins"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-lg px-3 py-1.5 text-xs font-black capitalize ${
                tab === t ? "bg-[#C6F432] text-[#141414] shadow-[1.5px_1.5px_0_#141414]" : "text-[#5C5954]"
              }`}
            >
              {t === "transactions"
                ? `Transactions (${data.transactions.length})`
                : t === "passes"
                ? `Access Passes (${data.passes.length})`
                : `Coins (${data.coinTxs.length})`}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Payment Ledger Entries" value={data.transactions.length} />
        <StatCard label="Active Access Passes" value={data.passes.filter((p) => p.status === "ACTIVE").length} surface="lime" />
        <StatCard label="Access Pass Revenue" value={formatInr(activePassTotal)} surface="sunny" />
        <StatCard label="Chat Unlocks Purchased" value={data.chatUnlocksCount} surface="lavender" />
      </div>

      {tab === "transactions" && (
        <div className="rounded-2xl border-2 border-[#141414] bg-white shadow-[3px_3px_0_#141414]">
          <div className="flex flex-col gap-3 border-b-2 border-[#141414] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C5954]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search user, booking #, gateway tx ID..."
                className="w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] py-2 pl-9 pr-3 text-xs font-semibold focus:bg-white focus:outline-none"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-1.5 text-xs font-bold focus:outline-none"
            >
              <option value="ALL">All Types</option>
              <option value="ESCROW_DEPOSIT">Escrow Deposit</option>
              <option value="HOST_PAYOUT">Host Payout</option>
              <option value="PLATFORM_FEE">Platform Fee</option>
              <option value="WALLET_CASHOUT">Wallet Cashout</option>
              <option value="PASS_PURCHASE">Pass Purchase</option>
              <option value="HOST_REGISTRATION">Host Registration</option>
              <option value="CANCELLATION_PENALTY">Cancellation Penalty</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b-2 border-[#141414] bg-[#FFF8EE] text-[11px] font-black uppercase tracking-wider text-[#5C5954]">
                  <th className="px-4 py-3">Date & User</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Gateway / Ref</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141414]/15">
                {filteredTx.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-xs font-semibold text-[#5C5954]">
                      <CreditCard className="mx-auto mb-2 h-7 w-7" />
                      No payment transactions recorded matching filters.
                    </td>
                  </tr>
                ) : (
                  filteredTx.map((t) => (
                    <tr key={t.id} className="hover:bg-[#FFF8EE]/70">
                      <td className="px-4 py-3">
                        <div className="font-bold text-[#141414]">{t.userName}</div>
                        <div className="text-[11px] text-[#5C5954]">
                          {new Date(t.createdAt).toLocaleString("en-IN")}
                          {t.bookingNumber ? ` | ${t.bookingNumber}` : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-[#141414]">
                        {t.type}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-xs font-bold text-[#141414]">{t.gateway}</div>
                        <div className="font-mono text-[11px] text-[#5C5954]">
                          {t.gatewayTransactionId || t.recipientUpiId || "—"}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-black tabular-nums text-[#141414]">
                        {formatInr(t.amount)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={t.status} />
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
        <div className="overflow-x-auto rounded-2xl border-2 border-[#141414] bg-white shadow-[3px_3px_0_#141414]">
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
      )}

      {tab === "coins" && (
        <div className="overflow-x-auto rounded-2xl border-2 border-[#141414] bg-white shadow-[3px_3px_0_#141414]">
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
      )}
    </div>
  );
}
