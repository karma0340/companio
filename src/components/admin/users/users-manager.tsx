"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Coins, Loader2, Search, ShieldBan, ShieldCheck } from "lucide-react";
import { StatCard } from "@/components/admin/shared/stat-card";
import { StatusBadge } from "@/components/admin/shared/status-badge";
import { DetailDrawer } from "@/components/admin/shared/detail-drawer";
import type { AdminUserRow } from "@/lib/admin/catalog-users-queries";

export function UsersManager({ users }: { users: AdminUserRow[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [segment, setSegment] = useState<"all" | "genuine" | "seeded">("all");
  const [selectedUser, setSelectedUser] = useState<AdminUserRow | null>(null);
  const [coinDelta, setCoinDelta] = useState(50);
  const [coinNote, setCoinNote] = useState("Admin courtesy coin adjustment");
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
      if (segment === "genuine" && u.isSeeded) return false;
      if (segment === "seeded" && !u.isSeeded) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        (u.phone || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.city || "").toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter, segment]);

  async function patchUser(
    userId: string,
    payload: { isSuspended?: boolean; isSeeded?: boolean; isKycVerified?: boolean; coinDelta?: number; coinNote?: string },
    successMsg: string
  ) {
    setSaving(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setBanner({ type: "err", msg: json.error || "Update failed." });
        return;
      }
      setBanner({ type: "ok", msg: successMsg });
      setSelectedUser(null);
      router.refresh();
    } catch {
      setBanner({ type: "err", msg: "Network error updating user." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="rounded-xl sm:rounded-2xl border-2 border-[#141414] bg-white p-3.5 sm:p-5 shadow-[2.5px_2.5px_0_#141414]">
        <h1 className="font-display text-lg sm:text-2xl font-black text-[#141414]">
          Users & Accounts Directory
        </h1>
        <p className="mt-0.5 text-xs sm:text-sm font-medium text-[#5C5954]">
          Search members and hosts, adjust coin balances with ledger entries, or suspend problematic accounts.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Total Accounts" value={users.length} />
        <StatCard
          label="Genuine Signups"
          value={users.filter((u) => !u.isSeeded).length}
          surface="lime"
        />
        <StatCard
          label="Hosts"
          value={users.filter((u) => u.role === "COMPANION").length}
          surface="sunny"
        />
        <StatCard
          label="Suspended Accounts"
          value={users.filter((u) => u.isSuspended).length}
          badgeTone="rose"
        />
      </div>

      {banner && (
        <div
          className={`rounded-2xl border-2 border-[#141414] px-4 py-3 text-xs font-extrabold ${
            banner.type === "ok"
              ? "bg-[#C6F432] text-[#141414]"
              : "bg-[#FFE4E6] text-[#9F1239]"
          }`}
        >
          {banner.msg}
        </div>
      )}

      <div className="rounded-2xl border-2 border-[#141414] bg-white shadow-[3px_3px_0_#141414]">
        <div className="flex flex-col gap-3 border-b-2 border-[#141414] p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C5954]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, email, city..."
              className="w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] py-2 pl-9 pr-3 text-xs font-semibold focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border-2 border-[#141414] bg-[#FFF8EE] p-1">
              {(["all", "genuine", "seeded"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSegment(s)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-black uppercase ${
                    segment === s ? "bg-[#141414] text-white" : "text-[#5C5954]"
                  }`}
                >
                  {s === "all" ? "All" : s === "genuine" ? "Genuine" : "Managed"}
                </button>
              ))}
            </div>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-1.5 text-xs font-bold focus:outline-none"
            >
              <option value="ALL">All Roles</option>
              <option value="MEMBER">Member</option>
              <option value="COMPANION">Host</option>
            </select>
          </div>
        </div>

        {/* Mobile Cards (< md) */}
        <div className="divide-y divide-[#141414]/15 md:hidden">
          {filtered.map((u) => (
            <div key={u.id} className="p-3.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-bold text-sm text-[#141414]">
                    <span className="truncate">{u.name}</span>
                    {u.isSeeded && (
                      <span className="rounded border border-[#141414] bg-[#E0E7FF] px-1 py-0.5 text-[9px] font-black shrink-0">
                        MANAGED
                      </span>
                    )}
                  </div>
                  <div className="font-mono text-[11px] text-[#5C5954] truncate">
                    {u.phone || u.email || "No contact"} · {u.role}
                  </div>
                </div>

                <div className="text-right shrink-0 font-mono">
                  <div className="text-xs font-black text-[#141414]">{u.coinBalance} coins</div>
                  <div className="text-[10px] text-[#5C5954]">
                    ₹{Math.round(u.walletBalance).toLocaleString("en-IN")}
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <StatusBadge
                  status={u.isSuspended ? "FAILED" : "ACTIVE"}
                  label={u.isSuspended ? "Suspended" : "Active"}
                />
                <button
                  type="button"
                  onClick={() => {
                    setSelectedUser(u);
                    setCoinDelta(50);
                  }}
                  className="rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-2.5 py-1 text-[11px] font-extrabold hover:bg-[#C6F432]"
                >
                  Manage
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table (md+) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b-2 border-[#141414] bg-[#FFF8EE] text-[11px] font-black uppercase tracking-wider text-[#5C5954]">
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role / City</th>
                <th className="px-4 py-3 text-right">Coins / Wallet</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141414]/15">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-[#FFF8EE]/70">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5 font-bold text-[#141414]">
                      <span>{u.name}</span>
                      {u.isSeeded && (
                        <span className="rounded border border-[#141414] bg-[#E0E7FF] px-1.5 py-0.5 text-[10px] font-black">
                          MANAGED
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-xs text-[#5C5954]">
                      {u.phone || u.email || "No contact"}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-mono text-xs font-bold">{u.role}</div>
                    <div className="text-xs text-[#5C5954]">{u.city || "—"}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    <div className="font-black text-[#141414]">{u.coinBalance} coins</div>
                    <div className="text-[11px] text-[#5C5954]">
                      ₹{Math.round(u.walletBalance).toLocaleString("en-IN")} | {u.bookingsCount} bkgs
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      status={u.isSuspended ? "FAILED" : "ACTIVE"}
                      label={u.isSuspended ? "Suspended" : "Active"}
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedUser(u);
                        setCoinDelta(50);
                      }}
                      className="rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-1.5 text-xs font-extrabold hover:bg-[#C6F432]"
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <DetailDrawer
        open={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        title={selectedUser?.name || "User Account"}
        subtitle={`Role: ${selectedUser?.role || ""} | Coins: ${selectedUser?.coinBalance ?? 0}`}
      >
        {selectedUser && (
          <div className="space-y-5">
            <div className="rounded-2xl border-2 border-[#141414] bg-white p-4">
              <h4 className="font-display text-sm font-black text-[#141414]">Account Safety Flags</h4>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    patchUser(
                      selectedUser.id,
                      { isSuspended: !selectedUser.isSuspended },
                      selectedUser.isSuspended
                        ? `${selectedUser.name} unsuspended.`
                        : `${selectedUser.name} suspended.`
                    )
                  }
                  className={`inline-flex items-center gap-1.5 rounded-xl border-2 border-[#141414] px-3.5 py-2 text-xs font-black ${
                    selectedUser.isSuspended
                      ? "bg-[#C6F432] text-[#141414]"
                      : "bg-[#FFE4E6] text-[#9F1239]"
                  }`}
                >
                  {selectedUser.isSuspended ? (
                    <ShieldCheck className="h-4 w-4" />
                  ) : (
                    <ShieldBan className="h-4 w-4" />
                  )}
                  {selectedUser.isSuspended ? "Lift Account Suspension" : "Suspend Account"}
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    patchUser(
                      selectedUser.id,
                      { isSeeded: !selectedUser.isSeeded },
                      `Updated seeded flag for ${selectedUser.name}.`
                    )
                  }
                  className="rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3.5 py-2 text-xs font-bold"
                >
                  {selectedUser.isSeeded ? "Mark Genuine Account" : "Mark Managed/Seeded"}
                </button>
              </div>
            </div>

            <div className="rounded-2xl border-2 border-[#141414] bg-white p-4">
              <h4 className="flex items-center gap-1.5 font-display text-sm font-black text-[#141414]">
                <Coins className="h-4 w-4" />
                Manual Coin Balance Adjustment
              </h4>
              <p className="mt-0.5 text-xs text-[#5C5954]">
                Current balance: <strong className="font-mono">{selectedUser.coinBalance}</strong> coins. Use negative values to deduct.
              </p>

              <div className="mt-3 space-y-3">
                <input
                  type="number"
                  value={coinDelta}
                  onChange={(e) => setCoinDelta(Number(e.target.value))}
                  className="w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-2 font-mono text-sm font-bold"
                />
                <input
                  type="text"
                  value={coinNote}
                  onChange={(e) => setCoinNote(e.target.value)}
                  placeholder="Ledger reason..."
                  className="w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-2 text-xs font-semibold"
                />
                <button
                  type="button"
                  disabled={saving || coinDelta === 0}
                  onClick={() =>
                    patchUser(
                      selectedUser.id,
                      { coinDelta, coinNote },
                      `Adjusted ${selectedUser.name} coins by ${coinDelta >= 0 ? "+" : ""}${coinDelta}.`
                    )
                  }
                  className="inline-flex items-center gap-2 rounded-xl border-2 border-[#141414] bg-[#C6F432] px-4 py-2 text-xs font-black text-[#141414] shadow-[2px_2px_0_#141414] disabled:opacity-50"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Apply Coin Adjustment
                </button>
              </div>
            </div>
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}
