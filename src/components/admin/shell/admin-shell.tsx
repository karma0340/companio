'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  CalendarClock,
  Wallet,
  Receipt,
  ShieldAlert,
  UserCog,
  Settings,
  LogOut,
  Menu,
  X,
  RefreshCw,
  Loader2,
} from 'lucide-react';

export interface AdminNavCounts {
  hostsCount: number;
  pendingApplicationsCount: number;
  pendingBookingsCount: number;
  pendingPayoutsCount: number;
  activeSosCount: number;
  openTicketsCount: number;
  usersCount: number;
}

interface AdminShellProps {
  adminEmail: string;
  counts: AdminNavCounts;
  children: React.ReactNode;
}

export function AdminShell({ adminEmail, counts, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [navigatingHref, setNavigatingHref] = useState<string | null>(null);

  // Clear pending route loader whenever Next completes route navigation
  useEffect(() => {
    setNavigatingHref(null);
    setMobileOpen(false);
  }, [pathname]);

  // Safety fallback so overlay never gets stuck if navigation is cancelled
  useEffect(() => {
    if (!navigatingHref) return;
    const timer = setTimeout(() => setNavigatingHref(null), 12000);
    return () => clearTimeout(timer);
  }, [navigatingHref]);

  const startNavLoader = (targetHref: string) => {
    const cleanTarget = targetHref.split('?')[0];
    if (cleanTarget === pathname) return;
    setNavigatingHref(cleanTarget);
    setMobileOpen(false);
  };

  const handleMainClickCapture = (e: React.MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement | null;
    const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
    if (!anchor) return;
    if (anchor.target === '_blank' || anchor.hasAttribute('download')) return;
    const hrefAttr = anchor.getAttribute('href') || '';
    if (!hrefAttr.startsWith('/admin')) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    startNavLoader(hrefAttr);
  };

  const navGroups = [
    {
      label: 'Operations',
      items: [
        { href: '/admin', label: 'Overview Cockpit', icon: LayoutDashboard, badge: null },
        {
          href: '/admin/hosts',
          label: 'Hosts & Applications',
          icon: Users,
          badge: counts.pendingApplicationsCount > 0 ? `${counts.pendingApplicationsCount} Pending` : String(counts.hostsCount),
          alert: counts.pendingApplicationsCount > 0,
        },
        {
          href: '/admin/bookings',
          label: 'Bookings & Escrow',
          icon: CalendarClock,
          badge: String(counts.pendingBookingsCount),
          alert: counts.pendingBookingsCount > 0,
        },
        {
          href: '/admin/payouts',
          label: 'Host Payouts (T+2)',
          icon: Wallet,
          badge: String(counts.pendingPayoutsCount),
          alert: counts.pendingPayoutsCount > 0,
        },
      ],
    },
    {
      label: 'Trust & Ledger',
      items: [
        { href: '/admin/transactions', label: 'Transactions & Passes', icon: Receipt, badge: null },
        {
          href: '/admin/safety',
          label: 'Safety SOS & Tickets',
          icon: ShieldAlert,
          badge: String(counts.activeSosCount + counts.openTicketsCount),
          alert: counts.activeSosCount > 0 || counts.openTicketsCount > 0,
        },
        { href: '/admin/users', label: 'Users & Coins', icon: UserCog, badge: String(counts.usersCount) },
        { href: '/admin/settings', label: 'Cities, Activities & Audit', icon: Settings, badge: null },
      ],
    },
  ];

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/admin/auth/logout', { method: 'POST' });
      router.push('/');
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const SidebarBody = () => (
    <div className="flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center gap-2.5 p-2.5 rounded-xl border-2 border-ink bg-[#FFD23F] shadow-[2.5px_2.5px_0_#141414] mb-5">
          <div className="h-8 w-8 rounded-lg border-2 border-ink bg-white flex items-center justify-center font-display font-black text-sm text-ink">
            M
          </div>
          <div className="min-w-0">
            <div className="font-display text-sm font-black text-ink leading-tight">Meetzy Club</div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-ink/70">Admin Console</div>
          </div>
        </div>

        <nav className="space-y-4">
          {navGroups.map((group) => (
            <div key={group.label}>
              <div className="px-2 pb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-ink-muted">
                {group.label}
              </div>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === '/admin'
                      ? pathname === '/admin'
                      : pathname.startsWith(item.href);
                  const isPending = navigatingHref === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => startNavLoader(item.href)}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all border-2 ${
                        active
                          ? 'bg-[#C6F432] border-ink shadow-[2px_2px_0_#141414] font-black text-ink'
                          : isPending
                          ? 'bg-[#FFD23F] border-ink shadow-[2px_2px_0_#141414] font-black text-ink'
                          : 'border-transparent text-ink-soft hover:bg-paper hover:text-ink'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        {isPending ? (
                          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-ink" />
                        ) : (
                          <Icon className="h-4 w-4 shrink-0" />
                        )}
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge !== null && !isPending && (
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold tabular-nums shrink-0 ${
                            item.alert
                              ? 'bg-rose-50 border-rose-300 text-rose-700'
                              : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="pt-4 mt-4 border-t border-ink/15 space-y-2.5">
        <div className="rounded-xl border-2 border-ink bg-[#F6EFE3] p-2.5 shadow-[2px_2px_0_#141414] flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg border-2 border-ink bg-[#7B5CF0] text-white flex items-center justify-center font-display text-xs font-black shrink-0">
            OP
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-black text-ink truncate">{adminEmail}</div>
            <div className="text-[10px] font-bold text-ink-muted">Operator Admin</div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-ink bg-white px-3 py-2 text-xs font-black text-rose-700 hover:bg-rose-50 transition cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{loggingOut ? 'Signing Out...' : 'Sign Out Admin'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FFF8EE] text-ink">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-r-2 border-ink p-4 sticky top-0 h-screen overflow-y-auto">
        <SidebarBody />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex bg-black/40">
          <div className="w-72 bg-white border-r-2 border-ink p-4 h-full overflow-y-auto relative">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-3 right-3 rounded-lg border-2 border-ink p-1 bg-white"
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarBody />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-12 sm:h-14 bg-white border-b-2 border-ink px-3 sm:px-6 flex items-center justify-between gap-2 sticky top-0 z-30">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg border-2 border-ink bg-[#FFD23F] p-1.5 text-ink cursor-pointer shrink-0"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="font-display text-xs sm:text-sm font-black text-ink truncate">
              <span className="sm:hidden">Meetzy Admin</span>
              <span className="hidden sm:inline">Meetzy Club Operations Control</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setRefreshing(true);
                router.refresh();
                setTimeout(() => setRefreshing(false), 750);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-ink bg-white px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold text-ink shadow-[2px_2px_0_#141414] hover:bg-paper cursor-pointer whitespace-nowrap"
              aria-label="Refresh live data"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh Live Data</span>
            </button>
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center rounded-lg border-2 border-ink bg-[#C6F432] px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-black text-ink shadow-[2px_2px_0_#141414] whitespace-nowrap"
            >
              Live Site
            </Link>
          </div>
        </header>

        {/* Top Navigation Loader Bar */}
        {(navigatingHref || refreshing) && (
          <div className="sticky top-12 sm:top-14 z-30 h-1.5 w-full overflow-hidden border-b border-ink bg-[#FFF8EE]">
            <div className="h-full w-1/2 animate-pulse bg-gradient-to-r from-[#FFD23F] via-[#C6F432] to-[#141414]" />
          </div>
        )}

        <main
          onClickCapture={handleMainClickCapture}
          className="relative flex-1 p-3 sm:p-5 lg:p-7 space-y-4 sm:space-y-6 max-w-[1440px] w-full mx-auto min-w-0"
        >
          {navigatingHref && (
            <div className="fixed inset-x-0 bottom-5 z-40 flex justify-center pointer-events-none px-4">
              <div className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-[#FFD23F] px-4 py-2 text-xs font-black text-ink shadow-[3px_3px_0_#141414]">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading page data...</span>
              </div>
            </div>
          )}
          <div className={navigatingHref ? 'opacity-60 transition-opacity duration-150 pointer-events-none' : 'transition-opacity duration-150'}>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
