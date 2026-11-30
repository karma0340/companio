"use client";

import { useState } from "react";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { Menu, ShieldCheck } from "lucide-react";

interface AdminShellProps {
  children: React.ReactNode;
  pendingKycCount: number;
  activeSosCount: number;
  operatorName: string;
}

export function AdminShell({
  children,
  pendingKycCount,
  activeSosCount,
  operatorName,
}: AdminShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-paper text-ink font-sans antialiased flex flex-col lg:flex-row p-3 sm:p-5 gap-4 selection:bg-lime selection:text-ink">
      {/* Mobile Top Header */}
      <div className="lg:hidden flex items-center justify-between bg-white border-2 border-ink rounded-2xl p-3 shadow-brutal-sm">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 rounded-xl border-2 border-ink bg-paper-deep text-ink hover:bg-paper"
            aria-label="Open Navigation Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-lime border-2 border-ink flex items-center justify-center font-display font-black text-ink text-xs">
              M
            </div>
            <span className="font-display font-black text-sm text-ink">
              Meetzy Admin
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {pendingKycCount > 0 && (
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-lime border border-ink text-ink">
              {pendingKycCount} Approvals
            </span>
          )}
          {activeSosCount > 0 && (
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-danger border border-ink text-white animate-pulse">
              SOS Active
            </span>
          )}
        </div>
      </div>

      {/* Mobile Menu Backdrop & Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-ink/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-50 w-72 max-w-[85vw] h-full p-3">
            <AdminSidebar
              pendingKycCount={pendingKycCount}
              activeSosCount={activeSosCount}
              operatorName={operatorName}
              onCloseMobile={() => setMobileMenuOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Desktop Sticky Left Sidebar */}
      <div className="hidden lg:block h-[calc(100vh-2.5rem)] sticky top-5">
        <AdminSidebar
          pendingKycCount={pendingKycCount}
          activeSosCount={activeSosCount}
          operatorName={operatorName}
        />
      </div>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0">
        <div className="max-w-7xl w-full mx-auto pb-12">
          {children}
        </div>
      </main>
    </div>
  );
}
