'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Mail, AlertCircle, Loader2, ShieldCheck } from 'lucide-react';

export function AdminLoginForm({ accessKey }: { accessKey: string }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accessKey,
          email: email.trim(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'Authentication failed.');
        return;
      }
      router.push(data.redirectTo || '/admin');
      router.refresh();
    } catch {
      setError('Network error while signing in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8EE] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl border-2 border-ink bg-white p-7 sm:p-9 shadow-[6px_6px_0_#141414] space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-[#FFD23F] px-3 py-1 text-[11px] font-black uppercase text-ink shadow-[2px_2px_0_#141414]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Restricted Operations Console</span>
          </div>
          <h1 className="font-display text-2xl font-black text-ink">
            Meetzy Club Admin Sign-In
          </h1>
          <p className="text-xs font-medium text-ink-soft">
            Authenticate with your official admin credentials to access platform controls, payouts, and safety alerts.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border-2 border-rose-600 bg-rose-50 p-3 text-xs font-bold text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="block text-[11px] font-black uppercase text-ink">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(null);
                }}
                placeholder="Enter admin email"
                className="w-full rounded-xl border-2 border-ink bg-[#FFF8EE]/60 pl-9 pr-3 py-2.5 text-sm font-bold text-ink focus:bg-white focus:outline-none"
                required
                autoFocus
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-black uppercase text-ink">
              Admin Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                placeholder="Enter admin password"
                className="w-full rounded-xl border-2 border-ink bg-[#FFF8EE]/60 pl-9 pr-3 py-2.5 text-sm font-bold text-ink focus:bg-white focus:outline-none"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-ink bg-[#C6F432] py-3 font-display text-sm font-black text-ink shadow-[3px_3px_0_#141414] hover:bg-[#d8fa68] disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Verifying Admin Session...</span>
              </>
            ) : (
              <span>Enter Operations Dashboard</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
