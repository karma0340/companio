"use client";

import { useState } from "react";
import Link from "next/link";
import {
  X,
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  RefreshCw,
  Coins,
  Check,
  AlertCircle,
  Clock,
  User,
  Coffee,
  ExternalLink,
} from "lucide-react";
import type { AdminTransactionItem } from "@/lib/admin-transaction-queries";

interface TransactionDetailDrawerProps {
  transaction: AdminTransactionItem | null;
  isOpen: boolean;
  onClose: () => void;
  onRefundSuccess?: (transactionId: string) => void;
}

export function TransactionDetailDrawer({
  transaction,
  isOpen,
  onClose,
  onRefundSuccess,
}: TransactionDetailDrawerProps) {
  const [loadingRefund, setLoadingRefund] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  if (!isOpen || !transaction) return null;

  async function handleRefund() {
    if (!transaction) return;
    const confirmed = window.confirm(
      `Issue full refund of ₹${transaction.amount} for payment ${transaction.gatewayTransactionId} back to member ${transaction.member.name}?`
    );
    if (!confirmed) return;

    setLoadingRefund(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      const res = await fetch("/api/admin/transactions/refund", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transactionId: transaction.id,
          reason: "Operator initiated full payment refund from transactions ledger",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setActionError(data.error || "Failed to process refund.");
        setLoadingRefund(false);
        return;
      }

      setActionSuccess(data.message);
      onRefundSuccess?.(transaction.id);
    } catch {
      setActionError("Network error. Please try again.");
    } finally {
      setLoadingRefund(false);
    }
  }

  const txDate = new Date(transaction.createdAt).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-ink/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <div className="relative z-50 w-full max-w-xl bg-white h-full border-l-2 border-ink shadow-brutal flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="p-5 border-b-2 border-ink/10 flex items-center justify-between bg-paper/60">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider">
                Financial Transaction Receipt
              </span>
              <span
                className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                  transaction.status === "SUCCESS"
                    ? "bg-emerald-100 border-emerald-400 text-emerald-800"
                    : transaction.status === "FAILED"
                    ? "bg-danger-soft border-danger text-danger"
                    : "bg-sunny border-ink text-ink"
                }`}
              >
                ● {transaction.status === "SUCCESS"
                  ? "Payment Successful"
                  : transaction.status === "FAILED"
                  ? "Payment Failed"
                  : "Refunded to Member"}
              </span>
            </div>
            <h2 className="text-xl font-display font-black text-ink mt-0.5 font-mono">
              {transaction.gatewayTransactionId}
            </h2>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl border-2 border-ink bg-white text-ink hover:bg-paper-deep transition-colors shadow-brutal-xs"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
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

          {/* 1. Failure Reason Banner (if failed) */}
          {transaction.status === "FAILED" && (
            <div className="p-4 rounded-xl bg-danger-soft border-2 border-danger space-y-1">
              <div className="text-xs font-bold text-danger flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                <span>Payment Decline Diagnostics</span>
              </div>
              <p className="text-xs text-danger font-medium">
                {transaction.failureReason || "Bank UPI Server Timeout / User cancelled authentication in bank app"}
              </p>
            </div>
          )}

          {/* 2. Main Payment Summary */}
          <div className="bg-paper-deep rounded-2xl p-4 border-2 border-ink shadow-brutal-xs flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted block">
                Total Transaction Value
              </span>
              <div className="text-3xl font-display font-black text-ink mt-0.5">
                ₹{transaction.amount.toFixed(2)}
              </div>
              <span className="text-xs text-ink-soft">
                Payment Gateway: {transaction.gateway} (Auto-Captured)
              </span>
            </div>

            <div className="w-12 h-12 rounded-xl bg-white border-2 border-ink flex items-center justify-center text-ink shadow-brutal-xs">
              <CreditCard className="w-6 h-6" />
            </div>
          </div>

          {/* 3. Fee & Escrow Distribution */}
          <div className="bg-white rounded-2xl p-4 border-2 border-ink shadow-brutal-xs space-y-2.5">
            <h3 className="text-sm font-display font-black text-ink flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-ink-muted" />
              <span>Rupee Fee Breakdown & Escrow Split</span>
            </h3>

            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-ink-soft">
                <span>Companion Share (70%):</span>
                <span className="font-bold text-ink font-mono">₹{transaction.companionShare}.00</span>
              </div>
              <div className="flex items-center justify-between text-ink-soft">
                <span>Meetzy Platform Fee:</span>
                <span className="font-bold text-ink font-mono">₹{transaction.platformFee}.00</span>
              </div>
              <div className="flex items-center justify-between text-ink-soft">
                <span>GST (18% on platform fee):</span>
                <span className="font-bold text-ink font-mono">₹{transaction.gstAmount}.00</span>
              </div>
              <div className="flex items-center justify-between text-ink-soft">
                <span>Gateway Processing Fee (2%):</span>
                <span className="font-bold text-ink font-mono">₹{transaction.gatewayFee}.00</span>
              </div>
              <div className="pt-2 border-t border-ink/15 flex items-center justify-between text-sm font-bold text-ink">
                <span>Net Credited to Meetzy Escrow:</span>
                <span className="font-display font-black text-base text-emerald-700 font-mono">
                  ₹{transaction.netCredited}.00
                </span>
              </div>
            </div>
          </div>

          {/* 4. Payer Details */}
          <div className="bg-white rounded-2xl p-4 border-2 border-ink shadow-brutal-xs space-y-2 text-xs">
            <div className="text-xs font-bold text-ink flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-ink-muted" />
              <span>Member & Payment Source</span>
            </div>

            <div className="flex items-center justify-between pb-2 border-b border-ink/10">
              <span className="text-ink-muted">Member Name:</span>
              <span className="font-bold text-ink">{transaction.member.name}</span>
            </div>

            <div className="flex items-center justify-between pb-2 border-b border-ink/10">
              <span className="text-ink-muted">Phone Number:</span>
              <span className="font-bold font-mono text-ink">{transaction.member.phone}</span>
            </div>

            <div className="flex items-center justify-between pb-2 border-b border-ink/10">
              <span className="text-ink-muted">Email:</span>
              <span className="font-bold text-ink">{transaction.member.email}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-ink-muted">Transaction Timestamp:</span>
              <span className="font-bold text-ink">{txDate}</span>
            </div>
          </div>

          {/* 5. Linked Meetup (if applicable) */}
          {transaction.bookingNumber && (
            <div className="p-3.5 rounded-xl bg-paper-deep border border-ink/20 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-ink flex items-center gap-1.5">
                  <Coffee className="w-3.5 h-3.5 text-ink-muted" />
                  <span>Linked Meetup: #{transaction.bookingNumber}</span>
                </span>
                <Link
                  href="/admin/bookings"
                  className="text-[11px] font-bold text-ink underline flex items-center gap-1 hover:text-ink-soft"
                >
                  <span>Open in Bookings</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>

              <div className="text-xs text-ink-soft">
                Companion: <strong className="text-ink">{transaction.companionName}</strong> · Venue:{" "}
                <strong className="text-ink">{transaction.venueName}</strong>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t-2 border-ink/10 bg-paper/60 flex items-center justify-between gap-3">
          {transaction.status === "SUCCESS" && (
            <button
              onClick={handleRefund}
              disabled={loadingRefund}
              className="px-4 py-2.5 rounded-xl bg-white border-2 border-danger text-danger text-xs font-bold hover:bg-danger-soft transition-colors shadow-brutal-xs flex items-center gap-1.5 disabled:opacity-50"
            >
              {loadingRefund ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RotateCcw className="w-3.5 h-3.5" />
              )}
              <span>Issue Full Refund (₹{transaction.amount})</span>
            </button>
          )}

          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-ink text-white text-xs font-bold hover:bg-ink-soft transition-all border-2 border-ink shadow-brutal-xs ml-auto"
          >
            Close Receipt
          </button>
        </div>
      </div>
    </div>
  );
}
