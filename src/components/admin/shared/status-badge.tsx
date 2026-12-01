import React from 'react';

type BadgeTone = 'green' | 'amber' | 'indigo' | 'rose' | 'neutral' | 'lime';

const TONE_MAP: Record<BadgeTone, string> = {
  green: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  indigo: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  rose: 'bg-rose-50 text-rose-800 border-rose-200',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  lime: 'bg-[#EDFBC0] text-ink border-ink',
};

export function inferStatusTone(status: string): BadgeTone {
  const s = (status || '').toUpperCase();
  if (
    ['APPROVED', 'CONFIRMED', 'COMPLETED', 'SUCCESS', 'ACTIVE', 'RESOLVED', 'RELEASED_TO_HOST'].includes(s)
  ) {
    return 'green';
  }
  if (['PENDING', 'PENDING_ACCEPTANCE', 'UNDER_REVIEW', 'SUBMITTED', 'IN_PROGRESS', 'HELD_IN_ESCROW', 'INVESTIGATING'].includes(s)) {
    return 'amber';
  }
  if (['FAILED', 'CANCELLED', 'REJECTED', 'SUSPENDED', 'DISPUTED', 'OPEN', 'EXPIRED'].includes(s)) {
    return 'rose';
  }
  if (['FEE_PAID', 'REFUNDED', 'REFUNDED_TO_MEMBER', 'FALSE_ALARM', 'COMPANION'].includes(s)) {
    return 'indigo';
  }
  return 'neutral';
}

export function StatusBadge({
  status,
  label,
  tone,
}: {
  status: string;
  label?: string;
  tone?: BadgeTone;
}) {
  const resolvedTone = tone || inferStatusTone(status);
  const text = label || status.replace(/_/g, ' ');
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold capitalize whitespace-nowrap ${TONE_MAP[resolvedTone]}`}
    >
      {text}
    </span>
  );
}
