"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, ArrowRight, KeyRound, AlertCircle, Sparkles } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [passcode, setPasscode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!passcode.trim()) {
      setError("Please enter the admin passcode.");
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
        setError(data.error || "Invalid passcode.");
        setLoading(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  function handleQuickPass() {
    setPasscode("meetzy@admin2026");
  }

  return (
    <div className="min-h-screen bg-paper flex items-center justify-center p-4 sm:p-6 font-sans selection:bg-lime selection:text-ink">
      <div className="w-full max-w-md">
        {/* Top Brand Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-lime border-2 border-ink text-ink text-xs font-black uppercase tracking-wider mb-3 shadow-brutal-xs">
            <ShieldCheck className="w-4 h-4" />
            <span>Meetzy Club Internal Operations</span>
          </div>
          <h1 className="text-3xl font-display font-black text-ink tracking-tight">
            Admin Studio Sign In
          </h1>
          <p className="text-xs sm:text-sm text-ink-soft mt-1">
            Sign in with authorized operator passcode to access the operations dashboard.
          </p>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 border-2 border-ink shadow-brutal">
          <form onSubmit={handleLogin} className="space-y-5">
            {error && (
              <div className="p-3 rounded-xl bg-danger-soft border-2 border-danger text-danger text-xs font-bold flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 text-danger" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-2">
                Operator Security Passcode
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-ink-muted">
                  <KeyRound className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  placeholder="Enter passcode"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-paper-deep border-2 border-ink text-ink placeholder:text-ink-muted text-sm font-medium focus:outline-none focus:bg-white transition-all"
                  autoFocus
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl bg-ink hover:bg-ink-soft text-white text-sm font-bold flex items-center justify-center gap-2 border-2 border-ink shadow-brutal-sm transition-all disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Open Operations Portal</span>
                  <ArrowRight className="w-4 h-4 text-lime" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Key Helper */}
          <div className="mt-6 pt-5 border-t-2 border-ink/10 text-center">
            <button
              type="button"
              onClick={handleQuickPass}
              className="inline-flex items-center gap-1.5 text-xs text-ink-soft hover:text-ink font-bold transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Fill master key: <code className="bg-paper-deep px-1.5 py-0.5 rounded border border-ink/20 text-[11px] font-mono text-ink">meetzy@admin2026</code></span>
            </button>
          </div>
        </div>

        {/* Footer info */}
        <div className="text-center mt-6 text-xs text-ink-muted">
          Protected internal system for Meetzy authorized team members only.
        </div>
      </div>
    </div>
  );
}
