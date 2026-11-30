"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, ArrowRight, Lock, KeyRound, AlertCircle, Sparkles } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [passcode, setPasscode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!passcode.trim()) {
      setError("Please enter the operator passcode.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Invalid operator passcode.");
        setLoading(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch (err: any) {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  function handleQuickPass() {
    setPasscode("meetzy@admin2026");
  }

  return (
    <div className="min-h-screen bg-[#ECECE9] flex items-center justify-center p-4 sm:p-6 font-sans">
      <div className="w-full max-w-md">
        {/* Top Brand Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E2F952] text-[#111111] text-xs font-semibold uppercase tracking-wider mb-3 shadow-sm">
            <ShieldCheck className="w-4 h-4" />
            <span>Meetzy Club Internal Operations</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#141416] tracking-tight">
            Admin Back-Office
          </h1>
          <p className="text-sm text-[#6B7075] mt-1">
            Sign in with authorized operator credentials to access the live command center.
          </p>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_4px_24px_rgba(0,0,0,0.06)] border border-[#E2E2DF]/80">
          <form onSubmit={handleLogin} className="space-y-5">
            {error && (
              <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#6B7075] uppercase tracking-wider mb-2">
                Operator Security Passcode
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#6B7075]">
                  <KeyRound className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  placeholder="Enter operator key"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#E4E4E1]/40 border border-[#E2E2DF] text-[#141416] placeholder:text-[#94999E] text-sm focus:outline-none focus:ring-2 focus:ring-[#111111] transition-all"
                  autoFocus
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-2xl bg-[#111111] hover:bg-[#222222] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-md disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Enter Operations Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Operator Key Button */}
          <div className="mt-6 pt-5 border-t border-[#E2E2DF]/60 text-center">
            <button
              type="button"
              onClick={handleQuickPass}
              className="inline-flex items-center gap-1.5 text-xs text-[#6B7075] hover:text-[#111111] font-medium transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#A5C81C]" />
              <span>Use master dev key: <code className="bg-[#E4E4E1] px-1.5 py-0.5 rounded text-[11px] font-mono font-semibold text-[#111111]">meetzy@admin2026</code></span>
            </button>
          </div>
        </div>

        {/* Footer info */}
        <div className="text-center mt-6 text-xs text-[#94999E]">
          Protected by Meetzy Enterprise RBAC & Audit Trails
        </div>
      </div>
    </div>
  );
}
