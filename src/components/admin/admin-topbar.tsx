"use client";

import { useState } from "react";
import { Search, Bell, ChevronDown, Download, Menu, X, ShieldCheck } from "lucide-react";

interface AdminTopbarProps {
  onToggleMobileMenu?: () => void;
  selectedCity?: string;
  onCityChange?: (city: string) => void;
}

export function AdminTopbar({
  onToggleMobileMenu,
  selectedCity = "all",
  onCityChange,
}: AdminTopbarProps) {
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);

  const cities = [
    { label: "All Properties / Cities", value: "all" },
    { label: "Delhi NCR", value: "delhi" },
    { label: "Mumbai", value: "mumbai" },
    { label: "Bengaluru", value: "bengaluru" },
    { label: "Pune", value: "pune" },
    { label: "Hyderabad", value: "hyderabad" },
    { label: "Chandigarh", value: "chandigarh" },
  ];

  const currentCityLabel = cities.find((c) => c.value === selectedCity)?.label || "All Cities";

  return (
    <header className="flex items-center justify-between gap-3 mb-6">
      {/* Mobile Menu Button */}
      <button
        onClick={onToggleMobileMenu}
        className="lg:hidden p-2.5 rounded-2xl bg-white border border-[#E2E2DF] text-[#141416] hover:bg-[#E4E4E1]/40"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Search Input Bar (LeaseFlow / Lunor style) */}
      <div className="relative flex-1 max-w-md">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#94999E]">
          <Search className="w-4 h-4" />
        </div>
        <input
          type="text"
          placeholder="Search bookings, hosts, phone numbers, or payment IDs..."
          className="w-full pl-10 pr-12 py-2.5 rounded-2xl bg-white border border-[#E2E2DF]/80 text-[#141416] placeholder:text-[#94999E] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#111111] shadow-[0_1px_4px_rgba(0,0,0,0.02)] transition-all"
        />
        <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
          <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono text-[#94999E] bg-[#E4E4E1]/60 rounded-md border border-[#E2E2DF]">
            ⌘K
          </kbd>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2.5">
        {/* City Filter Dropdown (Image 1 'All properties' style) */}
        <div className="relative">
          <button
            onClick={() => setCityDropdownOpen(!cityDropdownOpen)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white border border-[#E2E2DF]/80 text-xs font-semibold text-[#141416] hover:bg-[#E4E4E1]/30 transition-all shadow-[0_1px_4px_rgba(0,0,0,0.02)]"
          >
            <span>{currentCityLabel}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#94999E]" />
          </button>

          {cityDropdownOpen && (
            <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-[#E2E2DF] py-1.5 z-50">
              {cities.map((c) => (
                <button
                  key={c.value}
                  onClick={() => {
                    onCityChange?.(c.value);
                    setCityDropdownOpen(false);
                  }}
                  className={`w-full text-left px-3.5 py-2 text-xs font-medium transition-colors ${
                    selectedCity === c.value
                      ? "bg-[#111111] text-white font-semibold"
                      : "text-[#141416] hover:bg-[#E4E4E1]/40"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notifications Bell */}
        <button
          title="Notifications"
          className="relative p-2.5 rounded-2xl bg-white border border-[#E2E2DF]/80 text-[#6B7075] hover:text-[#111111] hover:bg-[#E4E4E1]/40 shadow-[0_1px_4px_rgba(0,0,0,0.02)] transition-all"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#E2F952] ring-2 ring-white" />
        </button>

        {/* Action Button (Image 1 'View Leasing Pipeline' style) */}
        <a
          href="/admin/bookings"
          className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#111111] hover:bg-[#222222] text-white text-xs font-semibold shadow-sm transition-all"
        >
          <span>Live Meetup Pipeline</span>
          <span className="text-[10px] text-[#E2F952]">›</span>
        </a>
      </div>
    </header>
  );
}
