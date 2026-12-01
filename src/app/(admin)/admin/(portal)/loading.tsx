import React from "react";
import { Loader2 } from "lucide-react";

export default function AdminPortalLoading() {
  return (
    <div className="space-y-4 sm:space-y-6 animate-pulse">
      {/* Header Skeleton */}
      <div className="flex flex-col justify-between gap-3 rounded-xl sm:rounded-2xl border-2 border-[#141414] bg-white p-3.5 sm:p-5 shadow-[2.5px_2.5px_0_#141414] sm:flex-row sm:items-center">
        <div className="space-y-2">
          <div className="h-5 w-28 rounded-full bg-[#FFD23F]/60 border border-[#141414]/20" />
          <div className="h-7 w-56 rounded-lg bg-[#141414]/10" />
          <div className="h-3.5 w-72 max-w-full rounded bg-[#141414]/10" />
        </div>
        <div className="inline-flex items-center gap-2 self-start sm:self-auto rounded-xl border-2 border-[#141414] bg-[#C6F432] px-3.5 py-2 text-xs font-black text-[#141414] shadow-[2px_2px_0_#141414]">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading Live Data...</span>
        </div>
      </div>

      {/* 2-col Mobile / 4-col Desktop KPI Skeleton */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-xl sm:rounded-2xl border-2 border-[#141414] bg-white p-3.5 sm:p-5 shadow-[2.5px_2.5px_0_#141414] space-y-2.5"
          >
            <div className="h-3 w-20 rounded bg-[#141414]/10" />
            <div className="h-7 w-24 rounded-lg bg-[#141414]/15" />
            <div className="h-3 w-28 max-w-full rounded bg-[#141414]/10" />
          </div>
        ))}
      </div>

      {/* Content / Table Skeleton */}
      <div className="rounded-xl sm:rounded-2xl border-2 border-[#141414] bg-white shadow-[2.5px_2.5px_0_#141414] overflow-hidden">
        <div className="flex items-center justify-between border-b-2 border-[#141414] bg-[#FFF8EE] px-4 py-3">
          <div className="h-4 w-36 rounded bg-[#141414]/15" />
          <div className="h-7 w-24 rounded-lg bg-[#141414]/10" />
        </div>
        <div className="divide-y divide-[#141414]/15">
          {[0, 1, 2, 3, 4].map((row) => (
            <div key={row} className="flex items-center justify-between gap-3 p-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-10 w-10 rounded-xl bg-[#141414]/10 shrink-0" />
                <div className="space-y-1.5 min-w-0">
                  <div className="h-3.5 w-32 rounded bg-[#141414]/15" />
                  <div className="h-3 w-44 max-w-full rounded bg-[#141414]/10" />
                </div>
              </div>
              <div className="h-7 w-20 rounded-xl bg-[#141414]/10 shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
