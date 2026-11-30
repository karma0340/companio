"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  BarChart3,
  Receipt,
  Users,
  CalendarCheck,
  ShieldAlert,
  Coins,
  Settings,
  Search,
  ChevronDown,
  LogOut,
  Folder,
  Plus,
  Shield,
  FileText,
} from "lucide-react";

interface AdminSidebarProps {
  pendingKycCount?: number;
  activeSosCount?: number;
  operatorName?: string;
}

export function AdminSidebar({
  pendingKycCount = 4,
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

  const mainNav = [
    { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
    { label: "Analytics", href: "/admin/analytics", icon: BarChart3 },
    {
      label: "Hosts & KYC",
      href: "/admin/hosts/kyc",
      icon: Users,
      badge: pendingKycCount > 0 ? String(pendingKycCount) : null,
    },
    { label: "Bookings", href: "/admin/bookings", icon: CalendarCheck },
    {
      label: "Emergency SOS",
      href: "/admin/safety/alerts",
      icon: ShieldAlert,
      badge: activeSosCount > 0 ? "Active" : null,
      isEmergency: activeSosCount > 0,
    },
    { label: "Host Payouts", href: "/admin/payouts", icon: Coins },
    { label: "Settings", href: "/admin/settings/audit-logs", icon: Settings },
  ];

  const quickLinks = [
    { label: "Reports & Logs", href: "/admin/analytics", icon: FileText },
    { label: "Transactions", href: "/admin/transactions", icon: Receipt },
  ];

  const cityHubs = [
    { label: "Delhi NCR Hub", href: "/admin/catalog/cities" },
    { label: "Mumbai Hub", href: "/admin/catalog/cities" },
    { label: "Bengaluru Hub", href: "/admin/catalog/cities" },
  ];

  return (
    <aside className="w-60 shrink-0 flex flex-col h-full bg-white rounded-3xl p-4 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-[#E2E2DF]/80 select-none">
      {/* Brand Header (Lunor style) */}
      <div className="flex items-center justify-between px-2 pb-3.5 mb-2 border-b border-[#E2E2DF]/60">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-[#111111] text-[#E2F952] flex items-center justify-center font-bold text-xs shadow-xs">
            M
          </div>
          <span className="font-bold text-sm tracking-tight text-[#141416]">Meetzy</span>
        </div>
        <div className="flex items-center gap-1 text-[#94999E]">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <ChevronDown className="w-3.5 h-3.5" />
        </div>
      </div>

      {/* Lunor Search Pill with '/' Shortcut */}
      <div className="relative my-1">
        <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-[#94999E]">
          <Search className="w-3.5 h-3.5" />
        </div>
        <input
          type="text"
          placeholder="Search"
          className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-[#ECECE9]/50 border border-[#E2E2DF]/60 text-xs text-[#141416] placeholder:text-[#94999E] focus:outline-none focus:ring-1 focus:ring-[#111111] transition-all"
        />
        <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center pointer-events-none text-[11px] font-mono text-[#94999E]">
          /
        </div>
      </div>

      {/* Nav List */}
      <div className="flex-1 overflow-y-auto space-y-4 py-2 pr-0.5 custom-scrollbar">
        {/* Quick Links */}
        <div className="space-y-0.5">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <a
                key={item.label}
                href={item.href}
                className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-[#111111] text-white font-semibold shadow-xs"
                    : "text-[#6B7075] hover:text-[#111111] hover:bg-[#ECECE9]/50"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </a>
            );
          })}
        </div>

        {/* Main Workspace Navigation (Lunor style) */}
        <div className="space-y-0.5 pt-1 border-t border-[#E2E2DF]/60">
          {mainNav.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname === item.href || pathname.startsWith(item.href + "/");

            return (
              <a
                key={item.label}
                href={item.href}
                className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-[#111111] text-white font-semibold shadow-xs"
                    : "text-[#6B7075] hover:text-[#111111] hover:bg-[#ECECE9]/50"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-3.5 h-3.5 ${isActive ? "text-[#E2F952]" : ""}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                      item.isEmergency
                        ? "bg-red-500 text-white animate-pulse"
                        : "bg-[#E2F952] text-[#111111]"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </a>
            );
          })}
        </div>

        {/* City Hub Folders (Lunor folder style) */}
        <div className="space-y-1 pt-1.5 border-t border-[#E2E2DF]/60">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#94999E] px-2 mb-1">
            Active Hubs
          </div>
          {cityHubs.map((hub) => (
            <a
              key={hub.label}
              href={hub.href}
              className="flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs text-[#6B7075] hover:text-[#111111] hover:bg-[#ECECE9]/40 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Folder className="w-3 h-3 text-[#94999E]" />
                <span className="truncate">{hub.label}</span>
              </div>
              <span className="text-[10px] text-[#94999E]">›</span>
            </a>
          ))}
          <a
            href="/admin/catalog/cities"
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs text-[#94999E] hover:text-[#111111] transition-colors"
          >
            <Plus className="w-3 h-3" />
            <span>Add city hub</span>
          </a>
        </div>
      </div>

      {/* Operator Card (Lunor bottom card style) */}
      <div className="pt-3 border-t border-[#E2E2DF]/60 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-[#ECECE9] text-[#111111] font-bold text-[11px] flex items-center justify-center">
            {operatorName.slice(0, 2).toUpperCase()}
          </div>
          <div className="overflow-hidden">
            <div className="text-xs font-bold text-[#141416] truncate leading-tight">
              {operatorName}
            </div>
            <div className="text-[10px] text-[#94999E] truncate">Operations Lead</div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          title="Sign out"
          className="p-1 rounded-lg text-[#94999E] hover:text-red-500 hover:bg-red-50 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
}
