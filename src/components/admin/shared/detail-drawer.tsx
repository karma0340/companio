'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface DetailDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function DetailDrawer({ open, onClose, title, subtitle, children }: DetailDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]">
      <div
        className="w-full max-w-xl h-full bg-white border-l-2 border-ink shadow-[-6px_0_0_#141414] flex flex-col animate-in slide-in-from-right duration-200"
        role="dialog"
        aria-modal="true"
      >
        <div className="px-4 py-3 sm:px-6 sm:py-4 border-b-2 border-ink bg-[#FFF8EE] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-black text-ink truncate">{title}</h2>
            {subtitle && (
              <p className="text-[11px] sm:text-xs font-semibold text-ink-soft truncate mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-lg border-2 border-ink bg-white p-1.5 text-ink hover:bg-sunny cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-5">{children}</div>
      </div>
    </div>
  );
}
