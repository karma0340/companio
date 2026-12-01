import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  badgeText?: string;
  badgeTone?: 'green' | 'amber' | 'indigo' | 'rose' | 'neutral';
  surface?: 'white' | 'lime' | 'sunny' | 'lavender';
}

const SURFACE_CLASSES: Record<NonNullable<StatCardProps['surface']>, string> = {
  white: 'bg-white',
  lime: 'bg-[#EDFBC0]',
  sunny: 'bg-[#FFF1BF]',
  lavender: 'bg-[#F3EFFF]',
};

const BADGE_CLASSES: Record<NonNullable<StatCardProps['badgeTone']>, string> = {
  green: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  indigo: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  rose: 'bg-rose-50 text-rose-800 border-rose-200',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function StatCard({
  label,
  value,
  sublabel,
  badgeText,
  badgeTone = 'neutral',
  surface = 'white',
}: StatCardProps) {
  return (
    <div
      className={`rounded-xl sm:rounded-2xl border-2 border-ink p-3 sm:p-4 lg:p-5 shadow-[2px_2px_0_0_#141414] sm:shadow-[2.5px_2.5px_0_0_#141414] ${SURFACE_CLASSES[surface]}`}
    >
      <div className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-ink/70 leading-tight">
        {label}
      </div>
      <div className="mt-1 sm:mt-1.5 mb-1.5 sm:mb-2 font-display text-lg sm:text-2xl font-black text-ink tabular-nums tracking-tight leading-none">
        {value}
      </div>
      {(badgeText || sublabel) && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-ink-soft leading-snug">
          {badgeText && (
            <span
              className={`inline-flex items-center rounded-full border px-1.5 sm:px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${BADGE_CLASSES[badgeTone]}`}
            >
              {badgeText}
            </span>
          )}
          {sublabel && <span className="line-clamp-2">{sublabel}</span>}
        </div>
      )}
    </div>
  );
}
