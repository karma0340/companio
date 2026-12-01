"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, Coins, Loader2, Search, ShieldBan, ShieldCheck } from "lucide-react";
import { StatCard } from "@/components/admin/shared/stat-card";
import { StatusBadge } from "@/components/admin/shared/status-badge";
import { DetailDrawer } from "@/components/admin/shared/detail-drawer";
import type { AdminUserRow } from "@/lib/admin/catalog-users-queries";

interface UserDetailsPayload {
  bio: string;
  gender: string;
  emergencyContact: string;
  referralCode: string | null;
  lastActiveAt: string | null;
  createdAt: string;
  passes: Array<{
    id: string;
    tier: string;
    pricePaid: number;
    status: string;
    validUntil: string | null;
  }>;
  bookings: Array<{
    id: string;
    bookingNumber: string;
    status: string;
    totalAmount: number;
    scheduledDate: string;
    hostName: string;
    activityTitle: string;
  }>;
  coinTransactions: Array<{
    id: string;
    type: string;
    amount: number;
    balanceAfter: number;
    description: string;
    createdAt: string;
  }>;
}

export function UsersManager({ users: initialUsers }: { users: AdminUserRow[] }) {
  const router = useRouter();
  const [users, setUsers] = useState<AdminUserRow[]>(initialUsers);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [segment, setSegment] = useState<"all" | "genuine" | "seeded">("all");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<"profile" | "coins" | "history">("profile");

  // Drawer editable fields
  const [editName, setEditName] = useState("");
  const [editCity, setEditCity] = useState("");
  const [editArea, setEditArea] = useState("");
  const [editGender, setEditGender] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editEmergency, setEditEmergency] = useState("");
  const [editKyc, setEditKyc] = useState(false);

  const [details, setDetails] = useState<UserDetailsPayload | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const [coinDelta, setCoinDelta] = useState(50);
  const [coinNote, setCoinNote] = useState("Admin coin update");
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  useEffect(() => {
    setUsers(initialUsers);
  }, [initialUsers]);

  const selectedUser = useMemo(
    () => users.find((u) => u.id === selectedUserId) || null,
    [users, selectedUserId]
  );

  function openUserDrawer(u: AdminUserRow) {
    setSelectedUserId(u.id);
    setDrawerTab("profile");
    setEditName(u.name);
    setEditCity(u.city || "");
    setEditArea("");
    setEditGender("");
    setEditBio("");
    setEditEmergency("");
    setEditKyc(u.isKycVerified);
    setCoinDelta(50);
    setDetails(null);
    setLoadingDetails(true);

    fetch(`/api/admin/users/${u.id}`)
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && json.user) {
          setEditName(json.user.name || u.name);
          setEditCity(json.user.city || "");
          setEditArea(json.user.area || "");
          setEditGender(json.user.gender || "");
          setEditBio(json.user.bio || "");
          setEditEmergency(json.user.emergencyContact || "");
          setEditKyc(Boolean(json.user.isKycVerified));
          setDetails({
            bio: json.user.bio || "",
            gender: json.user.gender || "",
            emergencyContact: json.user.emergencyContact || "",
            referralCode: json.user.referralCode || null,
            lastActiveAt: json.user.lastActiveAt || null,
            createdAt: json.user.createdAt,
            passes: json.user.passes || [],
            bookings: json.user.bookings || [],
            coinTransactions: json.user.coinTransactions || [],
          });
        }
      })
      .catch(() => {})
      .finally(() => setLoadingDetails(false));
  }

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
    payload: {
      name?: string;
      city?: string;
      area?: string;
      bio?: string;
      gender?: string;
      emergencyContact?: string;
      isSuspended?: boolean;
      isSeeded?: boolean;
      isKycVerified?: boolean;
      coinDelta?: number;
      coinNote?: string;
    },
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
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? {
                ...u,
                name: json.user.name || u.name,
                city: json.user.city ?? u.city,
                coinBalance: json.user.coinBalance ?? u.coinBalance,
                isSuspended: json.user.isSuspended ?? u.isSuspended,
                isSeeded: json.user.isSeeded ?? u.isSeeded,
                isKycVerified: json.user.isKycVerified ?? u.isKycVerified,
              }
            : u
        )
      );
      setBanner({ type: "ok", msg: successMsg });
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
          Users
        </h1>
        <p className="mt-0.5 text-xs sm:text-sm font-medium text-[#5C5954]">
          View users, update profiles or coins, and block accounts.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="All Users" value={users.length} />
        <StatCard
          label="Real Users"
          value={users.filter((u) => !u.isSeeded).length}
          surface="lime"
        />
        <StatCard
          label="Hosts"
          value={users.filter((u) => u.role === "COMPANION").length}
          surface="sunny"
        />
        <StatCard
          label="Blocked"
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
                  {s === "all" ? "All" : s === "genuine" ? "Real" : "Demo"}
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
                        DEMO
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
                  label={u.isSuspended ? "Blocked" : "Active"}
                />
                <button
                  type="button"
                  onClick={() => openUserDrawer(u)}
                  className="rounded-xl border-2 border-[#141414] bg-[#C6F432] px-2.5 py-1 text-[11px] font-extrabold"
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
                          DEMO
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
                      label={u.isSuspended ? "Blocked" : "Active"}
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openUserDrawer(u)}
                      className="rounded-xl border-2 border-[#141414] bg-[#C6F432] px-3 py-1.5 text-xs font-extrabold shadow-[1.5px_1.5px_0_#141414]"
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
        onClose={() => setSelectedUserId(null)}
        title={selectedUser?.name || "User"}
        subtitle={`${selectedUser?.role || ""} | ${selectedUser?.coinBalance ?? 0} coins | ₹${Math.round(selectedUser?.walletBalance ?? 0).toLocaleString("en-IN")}`}
      >
        {selectedUser && (
          <div className="space-y-4">
            {/* Drawer Tabs */}
            <div className="inline-flex w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] p-1">
              <button
                type="button"
                onClick={() => setDrawerTab("profile")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-black ${
                  drawerTab === "profile" ? "bg-[#C6F432] shadow-[1.5px_1.5px_0_#141414]" : "text-[#5C5954]"
                }`}
              >
                Profile
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab("coins")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-black ${
                  drawerTab === "coins" ? "bg-[#FFD23F] shadow-[1.5px_1.5px_0_#141414]" : "text-[#5C5954]"
                }`}
              >
                Coins & Block
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab("history")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-black ${
                  drawerTab === "history" ? "bg-[#141414] text-white" : "text-[#5C5954]"
                }`}
              >
                History
              </button>
            </div>

            {drawerTab === "profile" && (
              <div className="rounded-2xl border-2 border-[#141414] bg-white p-4 space-y-3">
                <div className="text-xs text-[#5C5954] flex flex-wrap gap-2 justify-between">
                  <span>{selectedUser.phone || "No phone"}</span>
                  <span>{selectedUser.email || "No email"}</span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-extrabold uppercase">Name</label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-2 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-extrabold uppercase">Gender</label>
                    <select
                      value={editGender}
                      onChange={(e) => setEditGender(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-2 text-xs font-bold"
                    >
                      <option value="">Not set</option>
                      <option value="female">Female</option>
                      <option value="male">Male</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-extrabold uppercase">City</label>
                    <input
                      type="text"
                      value={editCity}
                      onChange={(e) => setEditCity(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-2 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-extrabold uppercase">Area</label>
                    <input
                      type="text"
                      value={editArea}
                      onChange={(e) => setEditArea(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-2 text-xs font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-extrabold uppercase">Emergency Contact</label>
                  <input
                    type="text"
                    value={editEmergency}
                    onChange={(e) => setEditEmergency(e.target.value)}
                    className="w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-2 font-mono text-xs font-bold"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-extrabold uppercase">About</label>
                  <textarea
                    rows={2}
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    className="w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-2 text-xs font-semibold"
                  />
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-2">
                  <span className="text-xs font-extrabold">Verified Account Badge</span>
                  <input
                    type="checkbox"
                    checked={editKyc}
                    onChange={(e) => setEditKyc(e.target.checked)}
                    className="h-4 w-4 accent-[#141414]"
                  />
                </label>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    patchUser(
                      selectedUser.id,
                      {
                        name: editName,
                        city: editCity,
                        area: editArea,
                        gender: editGender,
                        bio: editBio,
                        emergencyContact: editEmergency,
                        isKycVerified: editKyc,
                      },
                      `Saved profile updates for ${editName}.`
                    )
                  }
                  className="inline-flex items-center gap-2 rounded-xl border-2 border-[#141414] bg-[#C6F432] px-4 py-2 text-xs font-black shadow-[2px_2px_0_#141414]"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Save Profile
                </button>
              </div>
            )}

            {drawerTab === "coins" && (
              <div className="space-y-4">
                <div className="rounded-2xl border-2 border-[#141414] bg-white p-4">
                  <h4 className="font-display text-sm font-black text-[#141414]">Account Access</h4>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        patchUser(
                          selectedUser.id,
                          { isSuspended: !selectedUser.isSuspended },
                          selectedUser.isSuspended
                            ? `${selectedUser.name} unblocked.`
                            : `${selectedUser.name} blocked.`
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
                      {selectedUser.isSuspended ? "Unblock User" : "Block User"}
                    </button>

                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        patchUser(
                          selectedUser.id,
                          { isSeeded: !selectedUser.isSeeded },
                          `Updated account type for ${selectedUser.name}.`
                        )
                      }
                      className="rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3.5 py-2 text-xs font-bold"
                    >
                      {selectedUser.isSeeded ? "Mark Real User" : "Mark Demo User"}
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl border-2 border-[#141414] bg-white p-4">
                  <h4 className="flex items-center gap-1.5 font-display text-sm font-black text-[#141414]">
                    <Coins className="h-4 w-4" />
                    Update Coins
                  </h4>
                  <p className="mt-0.5 text-xs text-[#5C5954]">
                    Current balance: <strong className="font-mono">{selectedUser.coinBalance}</strong> coins. Use minus to remove coins.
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
                      placeholder="Reason..."
                      className="w-full rounded-xl border-2 border-[#141414] bg-[#FFF8EE] px-3 py-2 text-xs font-semibold"
                    />
                    <button
                      type="button"
                      disabled={saving || coinDelta === 0}
                      onClick={() =>
                        patchUser(
                          selectedUser.id,
                          { coinDelta, coinNote },
                          `Updated ${selectedUser.name} coins by ${coinDelta >= 0 ? "+" : ""}${coinDelta}.`
                        )
                      }
                      className="inline-flex items-center gap-2 rounded-xl border-2 border-[#141414] bg-[#C6F432] px-4 py-2 text-xs font-black text-[#141414] shadow-[2px_2px_0_#141414] disabled:opacity-50"
                    >
                      {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Save Coins
                    </button>
                  </div>
                </div>
              </div>
            )}

            {drawerTab === "history" && (
              <div className="space-y-4">
                {loadingDetails ? (
                  <div className="flex items-center justify-center gap-2 py-10 text-xs font-bold text-[#5C5954]">
                    <Loader2 className="h-4 w-4 animate-spin" /> Loading user history...
                  </div>
                ) : (
                  <>
                    <div className="rounded-2xl border-2 border-[#141414] bg-white p-4">
                      <h4 className="flex items-center gap-1.5 font-display text-sm font-black">
                        <CalendarClock className="h-4 w-4" />
                        Bookings ({details?.bookings.length ?? 0})
                      </h4>
                      {!details || details.bookings.length === 0 ? (
                        <p className="mt-2 text-xs text-[#5C5954]">No bookings placed yet.</p>
                      ) : (
                        <div className="mt-2 space-y-2">
                          {details.bookings.map((b) => (
                            <div
                              key={b.id}
                              className="flex items-center justify-between rounded-xl border border-[#141414]/20 bg-[#FFF8EE] p-2.5 text-xs"
                            >
                              <div>
                                <div className="font-mono font-black">{b.bookingNumber}</div>
                                <div className="text-[#5C5954]">
                                  with {b.hostName} · {b.activityTitle}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="font-mono font-bold">₹{Math.round(b.totalAmount)}</div>
                                <StatusBadge status={b.status} />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-2xl border-2 border-[#141414] bg-white p-4">
                      <h4 className="font-display text-sm font-black">
                        Coin History ({details?.coinTransactions.length ?? 0})
                      </h4>
                      {!details || details.coinTransactions.length === 0 ? (
                        <p className="mt-2 text-xs text-[#5C5954]">No coin activity yet.</p>
                      ) : (
                        <div className="mt-2 space-y-1.5">
                          {details.coinTransactions.map((c) => (
                            <div
                              key={c.id}
                              className="flex items-center justify-between rounded-lg bg-[#FFF8EE] px-2.5 py-2 text-xs"
                            >
                              <div className="min-w-0 pr-2">
                                <div className="font-bold truncate">{c.description}</div>
                                <div className="font-mono text-[10px] text-[#5C5954]">{c.type}</div>
                              </div>
                              <div
                                className={`font-mono font-black shrink-0 ${
                                  c.amount >= 0 ? "text-[#166534]" : "text-[#9F1239]"
                                }`}
                              >
                                {c.amount >= 0 ? `+${c.amount}` : c.amount}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}
