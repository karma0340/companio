'use client';

import React from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { RivePlayer } from '@/components/ui/rive-player';

export type PageShellVariant = 'default' | 'booking' | 'dashboard' | 'profile' | 'explore';

interface PageShellLoaderProps {
  variant?: PageShellVariant;
  label?: string;
}

export function PageShellLoader({
  variant = 'default',
  label = 'Loading Meetzy.club...',
}: PageShellLoaderProps) {
  return (
    <main
      aria-busy="true"
      aria-live="polite"
      className="flex-1 min-h-[calc(100dvh-64px)] w-full bg-paper px-4 sm:px-6 lg:px-8 py-6 sm:py-10 flex flex-col items-center justify-center"
    >
      <div className="w-full max-w-4xl flex flex-col items-center justify-center text-center gap-3 sm:gap-4">
        {/* Borderless Transparent Rive Mascot Loader */}
        <div className="h-32 w-32 sm:h-44 sm:w-44 md:h-52 md:w-52 flex items-center justify-center overflow-visible bg-transparent">
          <RivePlayer
            src="/rive/standby-happy.riv"
            className="h-full w-full"
            fallback={<Loader2 className="h-10 w-10 animate-spin text-ink" />}
          />
        </div>

        <div className="inline-flex items-center gap-2 rounded-full bg-sunny/80 px-4 py-1.5 font-display text-xs sm:text-sm font-black text-ink">
          <Sparkles className="h-3.5 w-3.5 text-ink animate-pulse" />
          <span>{label}</span>
        </div>

        {/* Soft, Borderless Ambient Shimmer Accents Keeping Viewport Grounded */}
        {variant === 'explore' ? (
          <div className="w-full grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 pt-4 opacity-50 animate-pulse">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="aspect-[4/5] rounded-2xl bg-paper-deep/80" />
            ))}
          </div>
        ) : (
          <div className="w-full max-w-md space-y-2.5 pt-2 opacity-50 animate-pulse">
            <div className="h-3.5 w-3/4 mx-auto rounded-full bg-paper-deep" />
            <div className="h-3 w-1/2 mx-auto rounded-full bg-paper-deep/80" />
          </div>
        )}
      </div>
    </main>
  );
}
