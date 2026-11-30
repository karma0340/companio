"use client";

import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  CalendarCheck,
  Users,
  Star,
  Receipt,
  Coins,
  ShieldAlert,
  MessageSquareOff,
  MapPin,
  LogOut,
  X,
  ShieldCheck,
} from "lucide-react";

interface AdminSidebarProps {
  pendingKycCount?: number;
  activeSosCount?: number;
  operatorName?: string;
  onCloseMobile?: () => void;
}

export function AdminSidebar({
  pendingKycCount = 4,
  activeSosCount = 0,
  operatorName = "Super Admin",
  onCloseMobile,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    try {
      await fetch("/api/admin/auth/logout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    } catch {
      window.location.href = "/admin/login";
    }
  }

  const navItems = [
    {
      label: "Overview",
      href: "/admin",
      icon: LayoutDashboard,
      badge: null,
    },
    {
      label: "Bookings & Meetups",
      href: "/admin/bookings",
      icon: CalendarCheck,
      badge: null,
    },
    {
      label: "Host Approvals",
      href: "/admin/hosts/kyc",
      icon: Users,
      badge: pendingKycCount > 0 ? `${pendingKycCount} New` : null,
      badgeColor: "bg-lime text-ink",
    },
    {
      label: "Active Companions",
      href: "/admin/hosts/directory",
      icon: Star,
      badge: null,
    },
    {
      label: "Payments & Refunds",
      href: "/admin/transactions",
      icon: Receipt,
      badge: null,
    },
    {
      label: "Host Payouts",
      href: "/admin/payouts",
      icon: Coins,
      badge: null,
    },
    {
      label: "Safety & SOS Alerts",
      href: "/admin/safety",
      icon: ShieldAlert,
      badge: activeSosCount > 0 ? "SOS Active" : null,
      badgeColor: "bg-danger text-white animate-pulse",
    },
    {
      label: "Chat Safety",
      href: "/admin/safety/chat",
      icon: MessageSquareOff,
      badge: null,
    },
    {
      label: "Cities & Cafes",
      href: "/admin/catalog/cities",
      icon: MapPin,
      badge: null,
    },
  ];

  return (
    <aside className="w-64 shrink-0 flex flex-col h-full bg-white rounded-2xl border-2 border-ink shadow-brutal-sm p-4 select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between pb-4 mb-3 border-b-2 border-ink/10">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-lime border-2 border-ink shadow-brutal-xs flex items-center justify-center font-display font-black text-ink text-sm">
            M
          </div>
          <div>
            <div className="font-display font-black text-base text-ink leading-tight flex items-center gap-1.5">
              <span>Meetzy Club</span>
            </div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
              Admin Studio
            </div>
          </div>
        </div>

        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg border-2 border-ink text-ink hover:bg-paper-deep transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation List */}
      <div className="flex-1 overflow-y-auto space-y-1.5 py-1 pr-0.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname === item.href || pathname.startsWith(item.href + "/");

          return (
            <Link
              key={item.label}
              href={item.href}
              onClick={onCloseMobile}
              className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all border-2 ${
                isActive
                  ? "bg-ink text-white border-ink shadow-brutal-xs translate-x-0.5"
                  : "bg-transparent text-ink border-transparent hover:bg-paper-deep hover:border-ink/20"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon
                  className={`w-4 h-4 ${
                    isActive ? "text-lime" : "text-ink-soft"
                  }`}
                />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-full border border-ink/30 ${
                    item.badgeColor || "bg-lime text-ink"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </div>

      {/* Trust & Live Status Badge */}
      <div className="my-3 p-2.5 rounded-xl bg-paper-deep border border-ink/15 flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        <div className="text-[11px] font-medium text-ink leading-tight">
          <span className="font-bold text-ink">Escrow Active:</span> 100% Funds
          Safely Protected
        </div>
      </div>

      {/* Operator Footer */}
      <div className="pt-3 border-t-2 border-ink/10 flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-sunny border-2 border-ink flex items-center justify-center font-display font-black text-ink text-xs shrink-0">
            {operatorName.slice(0, 2).toUpperCase()}
          </div>
          <div className="truncate">
            <div className="text-xs font-bold text-ink truncate leading-tight">
              {operatorName}
            </div>
            <div className="text-[10px] text-ink-muted truncate">
              Operations Lead
            </div>
          </div>
        </div>

        <button
          onClick={handleLogout}
          title="Sign Out"
          className="p-2 rounded-xl border-2 border-ink bg-white text-ink hover:bg-danger-soft hover:text-danger hover:border-danger transition-colors shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
}
