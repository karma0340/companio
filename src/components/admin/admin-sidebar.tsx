"use client";

import Link from "next/navigation";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  BarChart3,
  Receipt,
  Users,
  CalendarCheck,
  ShieldAlert,
  MessageSquareWarning,
  Coins,
  Ticket,
  MapPin,
  FileText,
  LogOut,
  ChevronDown,
  Sparkles,
  Zap,
} from "lucide-react";

interface AdminSidebarProps {
  pendingKycCount?: number;
  activeSosCount?: number;
  operatorName?: string;
}

export function AdminSidebar({
  pendingKycCount = 3,
  activeSosCount = 0,
  operatorName = "Super Admin",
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

  const navSections = [
    {
      title: "Operations",
      items: [
        {
          label: "Dashboard",
          href: "/admin",
          icon: LayoutDashboard,
          badge: null,
        },
        {
          label: "Analytics & Ratios",
          href: "/admin/analytics",
          icon: BarChart3,
          badge: null,
        },
        {
          label: "Transactions",
          href: "/admin/transactions",
          icon: Receipt,
          badge: null,
        },
        {
          label: "Bookings",
          href: "/admin/bookings",
          icon: CalendarCheck,
          badge: null,
        },
      ],
    },
    {
      title: "Supply & Hosts",
      items: [
        {
          label: "Host Applications",
          href: "/admin/hosts/kyc",
          icon: Users,
          badge: pendingKycCount > 0 ? String(pendingKycCount) : null,
          badgeColor: "bg-[#E2F952] text-[#111111]",
        },
        {
          label: "Host Directory",
          href: "/admin/hosts/directory",
          icon: Sparkles,
          badge: null,
        },
      ],
    },
    {
      title: "Trust & Safety",
      items: [
        {
          label: "Emergency SOS",
          href: "/admin/safety/alerts",
          icon: ShieldAlert,
          badge: activeSosCount > 0 ? `${activeSosCount} Active` : null,
          badgeColor: "bg-red-500 text-white animate-pulse",
        },
        {
          label: "Chat Audit",
          href: "/admin/safety/chat-audit",
          icon: MessageSquareWarning,
          badge: null,
        },
        {
          label: "Host Payouts",
          href: "/admin/payouts",
          icon: Coins,
          badge: null,
        },
      ],
    },
    {
      title: "Management",
      items: [
        {
          label: "Grievance Tickets",
          href: "/admin/support",
          icon: Ticket,
          badge: null,
        },
        {
          label: "Cities & Venues",
          href: "/admin/catalog/cities",
          icon: MapPin,
          badge: null,
        },
        {
          label: "Action Audit Logs",
          href: "/admin/settings/audit-logs",
          icon: FileText,
          badge: null,
        },
      ],
    },
  ];

  return (
    <aside className="w-64 shrink-0 flex flex-col h-full bg-white rounded-3xl p-4 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-[#E2E2DF]/80">
      {/* Brand Header */}
      <div className="flex items-center justify-between pb-3.5 mb-2 border-b border-[#E2E2DF]/60">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-[#111111] text-[#E2F952] flex items-center justify-center font-bold text-sm shadow-sm">
            M
          </div>
          <div>
            <div className="font-bold text-sm tracking-tight text-[#141416]">Meetzy Club</div>
            <div className="text-[11px] text-[#6B7075] flex items-center gap-1 font-medium">
              <span>6 Major Cities</span>
              <ChevronDown className="w-3 h-3 text-[#94999E]" />
            </div>
          </div>
        </div>
        <div className="w-2 h-2 rounded-full bg-[#E2F952] ring-4 ring-[#E2F952]/30" title="System Live" />
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-4 py-2 custom-scrollbar">
        {navSections.map((section, idx) => (
          <div key={idx} className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#94999E] px-3 mb-1.5">
              {section.title}
            </div>
            {section.items.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname === item.href || pathname.startsWith(item.href + "/");

              return (
                <a
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-between px-3 py-2 rounded-2xl text-xs font-semibold transition-all ${
                    isActive
                      ? "bg-[#111111] text-white shadow-sm"
                      : "text-[#6B7075] hover:text-[#111111] hover:bg-[#E4E4E1]/40"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${isActive ? "text-[#E2F952]" : "text-[#6B7075]"}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        item.badgeColor || "bg-[#E4E4E1] text-[#111111]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </a>
              );
            })}
          </div>
        ))}
      </div>

      {/* Live AI Status Pill (Image 1 LeaseFlow inspired) */}
      <div className="mt-3 p-3 rounded-2xl bg-[#E2F952]/20 border border-[#E2F952]/50 mb-3">
        <div className="flex items-center justify-between text-xs font-bold text-[#111111]">
          <span className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-[#88A60F]" />
            Escrow Engine
          </span>
          <span className="text-[10px] bg-[#E2F952] text-[#111111] px-1.5 py-0.5 rounded-md font-bold uppercase">
            Active
          </span>
        </div>
        <div className="text-[11px] text-[#6B7075] mt-1 font-medium">
          T+2 settlements running smoothly.
        </div>
      </div>

      {/* Operator Profile Card */}
      <div className="pt-3 border-t border-[#E2E2DF]/60 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#E4E4E1] text-[#111111] font-bold text-xs flex items-center justify-center">
            {operatorName.slice(0, 2).toUpperCase()}
          </div>
          <div className="overflow-hidden">
            <div className="text-xs font-bold text-[#141416] truncate">{operatorName}</div>
            <div className="text-[10px] text-[#6B7075] truncate">Super Admin</div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          title="Sign out"
          className="p-1.5 rounded-xl text-[#94999E] hover:text-red-500 hover:bg-red-50 transition-colors"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}
