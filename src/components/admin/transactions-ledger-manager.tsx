"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Receipt,
  Search,
  Download,
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Coins,
  ChevronRight,
  ShieldCheck,
  User,
  Coffee,
  ArrowUpDown,
  Filter,
} from "lucide-react";
import type { AdminTransactionItem, AdminTransactionsResponse } from "@/lib/admin-transaction-queries";
import { TransactionDetailDrawer } from "@/components/admin/transaction-detail-drawer";

export function TransactionsLedgerManager({
  initialData,
}: {
  initialData: AdminTransactionsResponse;
}) {
  const [transactions, setTransactions] = useState<AdminTransactionItem[]>(initialData.transactions);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [selectedType, setSelectedType] = useState("All Types");
  const [selectedTransaction, setSelectedTransaction] = useState<AdminTransactionItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Filter transactions
  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      // 1. Status Filter
      if (selectedStatus === "ESCROW_DEPOSIT") {
        if (tx.type !== "ESCROW_DEPOSIT") return false;
      } else if (selectedStatus !== "ALL" && tx.status !== selectedStatus) {
        return false;
      }

      // 2. Type Filter
      if (selectedType !== "All Types" && tx.type !== selectedType) {
        return false;
      }

      // 3. Search query
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchId = tx.gatewayTransactionId.toLowerCase().includes(q);
        const matchMember = tx.member.name.toLowerCase().includes(q) || tx.member.phone.includes(q);
        const matchBooking = tx.bookingNumber ? tx.bookingNumber.toLowerCase().includes(q) : false;
        const matchCompanion = tx.companionName ? tx.companionName.toLowerCase().includes(q) : false;
        if (!matchId && !matchMember && !matchBooking && !matchCompanion) {
          return false;
        }
      }

      return true;
    });
  }, [transactions, selectedStatus, selectedType, searchTerm]);

  // Live Counts
  const counts = useMemo(() => {
    let success = 0;
    let failed = 0;
    let refunded = 0;
    let escrow = 0;

    for (const tx of transactions) {
      if (tx.status === "SUCCESS") success++;
      else if (tx.status === "FAILED") failed++;
      else if (tx.status === "REFUNDED") refunded++;

      if (tx.type === "ESCROW_DEPOSIT") escrow++;
    }

    return {
      all: transactions.length,
      success,
      failed,
      refunded,
      escrow,
    };
  }, [transactions]);

  function handleOpenDrawer(tx: AdminTransactionItem) {
    setSelectedTransaction(tx);
    setDrawerOpen(true);
  }

  function handleRefundSuccess(txId: string) {
    setTransactions((prev) =>
      prev.map((t) => (t.id === txId ? { ...t, status: "REFUNDED" } : t))
    );

    if (selectedTransaction && selectedTransaction.id === txId) {
      setSelectedTransaction((prev) => (prev ? { ...prev, status: "REFUNDED" } : null));
    }
  }

  function handleExportCsv() {
    alert("Exporting " + filteredTransactions.length + " transaction records to Meetzy-Financial-Ledger.csv...");
  }

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Financial Control & Escrow Records
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-black text-ink tracking-tight">
            Payments & Refunds Ledger
          </h1>
          <p className="text-xs sm:text-sm text-ink-soft mt-0.5">
            Complete financial record of user payments, escrow deposits, failures & processed refunds.
          </p>
        </div>

        <button
          onClick={handleExportCsv}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border-2 border-ink text-xs font-bold text-ink hover:bg-paper-deep transition-all shadow-brutal-xs self-start sm:self-auto shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Records ({filteredTransactions.length})</span>
        </button>
      </div>

      {/* 2. Three Metric Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: Total Collections */}
        <div className="bg-white rounded-2xl p-5 border-2 border-ink shadow-brutal-sm flex items-start justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Total Collections Received
            </span>
            <div className="text-3xl font-display font-black text-ink mt-1">
              ₹{initialData.counts.totalCollections.toLocaleString("en-IN")}
            </div>
            <p className="text-xs text-ink-soft mt-1">
              Cleared user funds via Razorpay UPI
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border-2 border-ink flex items-center justify-center text-emerald-700 shrink-0">
            <Coins className="w-5 h-5" />
          </div>
        </div>

        {/* Card 2: Payment Success Rate */}
        <div className="bg-white rounded-2xl p-5 border-2 border-ink shadow-brutal-sm flex items-start justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Payment Success Rate
            </span>
            <div className="text-3xl font-display font-black text-ink mt-1">
              {initialData.counts.successRate}%
            </div>
            <p className="text-xs text-emerald-700 font-medium mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 inline" />
              {counts.success} success · {counts.failed} dropped
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-lime border-2 border-ink flex items-center justify-center text-ink shrink-0 shadow-brutal-xs">
            <CreditCard className="w-5 h-5" />
          </div>
        </div>

        {/* Card 3: Total Refunds */}
        <div className="bg-white rounded-2xl p-5 border-2 border-ink shadow-brutal-sm flex items-start justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Total Refunds Processed
            </span>
            <div className="text-3xl font-display font-black text-ink mt-1">
              ₹{initialData.counts.totalRefunded.toLocaleString("en-IN")}
            </div>
            <p className="text-xs text-ink-soft mt-1">
              {counts.refunded} refunds credited back to users
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-paper-deep border-2 border-ink flex items-center justify-center text-ink shrink-0">
            <RotateCcw className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 3. Search Bar & Type Filter */}
      <div className="bg-white rounded-2xl p-4 border-2 border-ink shadow-brutal-sm flex flex-col md:flex-row items-stretch md:items-center gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-ink-muted">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Search by Payment ID (pay_...), Member, Phone, or Booking #..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-paper-deep border-2 border-ink text-ink placeholder:text-ink-muted text-xs font-medium focus:outline-none focus:bg-white transition-all"
          />
        </div>

        {/* Category Dropdown */}
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-ink-muted shrink-0" />
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-paper-deep border-2 border-ink text-xs font-bold text-ink focus:outline-none focus:bg-white"
          >
            {initialData.types.map((t) => (
              <option key={t} value={t}>
                {t === "ESCROW_DEPOSIT"
                  ? "Meetup Booking Payment"
                  : t === "PASS_PURCHASE"
                  ? "Access Pass Membership"
                  : t === "HOST_REGISTRATION"
                  ? "Host Application Fee"
                  : t === "HOST_PAYOUT"
                  ? "Companion Payout"
                  : t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4. Status Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
        {[
          { label: "All Transactions", value: "ALL", count: counts.all },
          { label: "● Successful Payments", value: "SUCCESS", count: counts.success },
          { label: "✕ Failed / Dropped", value: "FAILED", count: counts.failed },
          { label: "↺ Refunded to Member", value: "REFUNDED", count: counts.refunded },
          { label: "Meetup Escrow Deposits", value: "ESCROW_DEPOSIT", count: counts.escrow },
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
                  : "bg-paper-deep text-ink border-ink/20"
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* 5. Transactions List / Cards */}
      <div className="space-y-3.5">
        {filteredTransactions.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 border-2 border-ink shadow-brutal-sm text-center">
            <div className="w-12 h-12 rounded-2xl bg-paper-deep border-2 border-ink flex items-center justify-center mx-auto text-ink mb-3 shadow-brutal-xs">
              <Receipt className="w-6 h-6 text-ink-muted" />
            </div>
            <h3 className="text-base font-display font-black text-ink">No transactions found</h3>
            <p className="text-xs text-ink-soft mt-1">
              There are no financial records matching the current filter criteria.
            </p>
            <button
              onClick={() => {
                setSelectedStatus("ALL");
                setSelectedType("All Types");
                setSearchTerm("");
              }}
              className="mt-4 px-4 py-2 rounded-xl bg-ink text-white text-xs font-bold border-2 border-ink hover:bg-ink-soft transition-all shadow-brutal-xs"
            >
              Show All Transactions
            </button>
          </div>
        ) : (
          filteredTransactions.map((tx) => {
            const txDate = new Date(tx.createdAt).toLocaleString("en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
            });

            return (
              <div
                key={tx.id}
                onClick={() => handleOpenDrawer(tx)}
                className="bg-white rounded-2xl p-5 border-2 border-ink shadow-brutal-sm hover:border-ink hover:shadow-brutal transition-all cursor-pointer flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                {/* Left Block: ID, Time, Member, Category, Booking */}
                <div className="flex-1 space-y-2.5">
                  {/* Top Line: Gateway ID, Time, Category, Status */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-black text-xs text-ink bg-paper-deep px-2.5 py-1 rounded-lg border border-ink/20">
                      {tx.gatewayTransactionId}
                    </span>
                    <span className="text-xs font-bold text-ink-soft">
                      {txDate} · {tx.gateway}
                    </span>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                        tx.status === "SUCCESS"
                          ? "bg-emerald-100 border-emerald-400 text-emerald-800"
                          : tx.status === "FAILED"
                          ? "bg-danger-soft border-danger text-danger"
                          : "bg-sunny border-ink text-ink"
                      }`}
                    >
                      ● {tx.status === "SUCCESS"
                        ? "Payment Successful"
                        : tx.status === "FAILED"
                        ? "Payment Failed"
                        : "Refunded to Member"}
                    </span>
                  </div>

                  {/* Member & Category */}
                  <div className="flex items-center gap-3 text-xs flex-wrap">
                    <div className="flex items-center gap-1.5 font-bold text-ink">
                      <User className="w-3.5 h-3.5 text-ink-muted" />
                      <span>{tx.member.name}</span>
                      <span className="text-[11px] text-ink-muted font-mono font-normal">
                        ({tx.member.phone})
                      </span>
                    </div>

                    <span>·</span>

                    <span className="font-semibold text-ink-soft bg-paper-deep px-2 py-0.5 rounded-md border border-ink/15">
                      {tx.typeLabel}
                    </span>

                    {tx.bookingNumber && (
                      <span className="text-[11px] text-ink-muted font-mono">
                        Booking: #{tx.bookingNumber} ({tx.companionName})
                      </span>
                    )}
                  </div>

                  {/* Failure note if failed */}
                  {tx.status === "FAILED" && tx.failureReason && (
                    <div className="text-[11px] font-bold text-danger flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Reason: {tx.failureReason}</span>
                    </div>
                  )}
                </div>

                {/* Right Block: Amount & Action */}
                <div className="flex items-center justify-between lg:justify-end gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-ink/10 shrink-0">
                  <div className="text-right">
                    <span className="text-[10px] font-bold text-ink-muted block uppercase">
                      Amount
                    </span>
                    <div className="font-display font-black text-base text-ink">
                      ₹{tx.amount.toFixed(2)}
                    </div>
                    {tx.type === "ESCROW_DEPOSIT" && (
                      <span className="text-[10px] text-emerald-700 font-bold block">
                        ₹{tx.companionShare} Companion Share
                      </span>
                    )}
                  </div>

                  <div className="w-9 h-9 rounded-xl border-2 border-ink bg-paper-deep hover:bg-lime flex items-center justify-center text-ink transition-colors shadow-brutal-xs">
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 6. Transaction Detail Drawer */}
      <TransactionDetailDrawer
        transaction={selectedTransaction}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onRefundSuccess={handleRefundSuccess}
      />
    </div>
  );
}
