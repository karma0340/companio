'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MapPin, Bookmark, Languages, Plus, Check, User } from 'lucide-react';
import { Companion } from '@/lib/types';
import { ACTIVITIES } from '@/lib/data/activities';
import { formatRupees } from '@/lib/utils';
import { ActivityIcon } from '@/components/ui/activity-icon';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/context/auth-context';
import { useCollectionsStore } from '@/lib/store/useCollectionsStore';

interface CompanionCardProps {
  companion: Companion;
  featured?: boolean;
  priority?: boolean;
  isLocked?: boolean;
  isCompared?: boolean;
  initialBookmarked?: boolean;
  onUnlockClick?: (companion: Companion) => void;
  onCompareClick?: (companion: Companion) => void;
}

export function CompanionCard({
  companion,
  priority = false,
  isCompared: externalCompared,
  initialBookmarked,
  onCompareClick,
}: CompanionCardProps) {
  const router = useRouter();
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const {
    savedIds,
    compareIds,
    toggleBookmark,
    toggleCompare,
  } = useCollectionsStore();

  const [pendingBookmark, setPendingBookmark] = useState(false);
  const [pendingCompare, setPendingCompare] = useState(false);

  const isBookmarked =
    isAuthenticated && (savedIds.includes(companion.id) || Boolean(initialBookmarked && savedIds.length === 0));
  const isCompared =
    isAuthenticated && (externalCompared !== undefined ? externalCompared : compareIds.includes(companion.id));

  // Determine a deterministic vibrant blur palette so cards are colorful and never empty
  const blurPalettes = [
    { bg: 'from-amber-200 via-rose-200 to-purple-200', orb1: 'bg-rose-400/40', orb2: 'bg-purple-400/40', orb3: 'bg-amber-300/50' },
    { bg: 'from-emerald-200 via-teal-200 to-cyan-200', orb1: 'bg-emerald-400/40', orb2: 'bg-cyan-400/40', orb3: 'bg-teal-300/50' },
    { bg: 'from-violet-200 via-fuchsia-200 to-pink-200', orb1: 'bg-fuchsia-400/40', orb2: 'bg-violet-400/40', orb3: 'bg-pink-300/50' },
    { bg: 'from-sky-200 via-indigo-200 to-blue-200', orb1: 'bg-indigo-400/40', orb2: 'bg-sky-400/40', orb3: 'bg-blue-300/50' },
    { bg: 'from-lime-200 via-emerald-200 to-yellow-200', orb1: 'bg-lime-400/40', orb2: 'bg-emerald-400/40', orb3: 'bg-yellow-300/50' },
    { bg: 'from-orange-200 via-amber-200 to-rose-200', orb1: 'bg-orange-400/40', orb2: 'bg-rose-400/40', orb3: 'bg-amber-300/50' },
  ];
  let hash = 0;
  for (let i = 0; i < companion.id.length; i++) {
    hash = (hash << 5) - hash + companion.id.charCodeAt(i);
    hash |= 0;
  }
  const palette = blurPalettes[Math.abs(hash) % blurPalettes.length];

  const redirectToLogin = (actionLabel: string) => {
    toast({
      title: 'Sign In Required',
      description: `Please log in to ${actionLabel}.`,
    });
    const nextPath =
      typeof window !== 'undefined'
        ? window.location.pathname + window.location.search
        : '/explore';
    router.push(`/login?intent=member&next=${encodeURIComponent(nextPath)}`);
  };

  const displayActivities =
    companion.rawActivities && companion.rawActivities.length > 0
      ? companion.rawActivities.map((label, idx) => {
          const fallbackSlug =
            companion.activities[idx] || companion.activities[0] || 'coffee-chat';
          return {
            key: `${label}-${idx}`,
            name: label,
            slug: fallbackSlug,
          };
        })
      : companion.activities
          .map((slug) => ACTIVITIES.find((a) => a.slug === slug))
          .filter(Boolean)
          .map((act) => ({
            key: act!.slug,
            name: act!.name,
            slug: act!.slug,
          }));

  const handleBookmarkToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();

    if (!isAuthenticated) {
      redirectToLogin('save hosts to Favorites');
      return;
    }

    if (pendingBookmark) return;
    setPendingBookmark(true);
    try {
      const result = await toggleBookmark(companion.id);
      if (result.requiresLogin) {
        redirectToLogin('save hosts to Favorites');
        return;
      }
      if (!result.ok) {
        toast({
          title: 'Could Not Update Favorites',
          description: result.error || 'Please try again.',
        });
        return;
      }

      toast({
        title: result.saved ? 'Saved to Favorites' : 'Removed from Favorites',
        description: result.saved
          ? `${companion.name} was added to your Saved favorites.`
          : `${companion.name} was removed from your Saved favorites.`,
      });
    } finally {
      setPendingBookmark(false);
    }
  };

  const handleCompare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();

    if (!isAuthenticated) {
      redirectToLogin('compare companions side-by-side');
      return;
    }

    if (onCompareClick) {
      onCompareClick(companion);
      return;
    }

    if (pendingCompare) return;
    setPendingCompare(true);
    try {
      const result = await toggleCompare(companion);
      if (result.requiresLogin) {
        redirectToLogin('compare companions side-by-side');
        return;
      }
      if (!result.ok) {
        toast({
          title: 'Compare Notice',
          description: result.error || 'Could not update comparison list.',
        });
        return;
      }

      toast({
        title: result.compared ? 'Added to Compare' : 'Removed from Compare',
        description: result.compared
          ? `${companion.name} added. Click Compare Now at the bottom to view side-by-side.`
          : `${companion.name} removed from your comparison list.`,
      });
    } finally {
      setPendingCompare(false);
    }
  };

  return (
    <div className="group relative flex flex-col justify-between rounded-2xl border-2 border-ink bg-white p-3 shadow-brutal hover:shadow-brutal-lg transition-all duration-200">
      <div>
        {/* Abstract Colorful Blurred Container with Embedded Name & City Overlay */}
        <Link href={`/companions/${companion.id}`} className="block">
          <div className={`relative aspect-[3.2/4] w-full overflow-hidden rounded-xl border-2 border-ink bg-gradient-to-br ${palette.bg} select-none`}>
            {/* Colorful Layered Blurred Orbs */}
            <div className={`absolute -top-12 -left-12 w-44 h-44 rounded-full ${palette.orb1} blur-2xl transition-transform duration-500 group-hover:scale-125`} />
            <div className={`absolute -bottom-10 -right-10 w-44 h-44 rounded-full ${palette.orb2} blur-2xl transition-transform duration-500 group-hover:scale-125`} />
            <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 rounded-full ${palette.orb3} blur-xl`} />

            {/* Centered Frosted Silhouette Badge */}
            <div className="absolute inset-0 flex items-center justify-center -translate-y-3 z-10">
              <div className="w-16 h-16 rounded-2xl border-2 border-ink/20 bg-white/40 backdrop-blur-md shadow-brutal-xs flex items-center justify-center group-hover:scale-110 transition-transform">
                <User className="w-8 h-8 text-ink/70" />
              </div>
            </div>

            {/* Top-Left Status Tag */}
            <div className="absolute top-2.5 left-2.5 z-20">
              <span
                className={`rounded-full border border-ink/40 px-2.5 py-0.5 text-[10px] font-black uppercase text-ink shadow-brutal-xs ${
                  companion.isFreeToday ? 'bg-[#D4F7A5]' : 'bg-lavender-soft/95'
                }`}
              >
                {companion.isFreeToday ? 'Available' : 'New'}
              </span>
            </div>

            {/* Bottom Photo Gradient & Clean Identity */}
            <div className="absolute inset-x-0 bottom-0 z-15 bg-gradient-to-t from-black/90 via-black/55 to-transparent p-3 pt-12 text-white">
              <h3 className="font-display text-lg sm:text-xl font-black text-white leading-tight truncate">
                {companion.name}
              </h3>
              <div className="mt-0.5 flex items-center gap-1 text-xs font-bold text-white/90">
                <MapPin className="h-3.5 w-3.5 text-white/80 shrink-0" />
                <span className="truncate">
                  {companion.area || companion.city}, {companion.age}
                </span>
              </div>
            </div>
          </div>
        </Link>

        {/* Top-Right Bookmark Button */}
        <button
          type="button"
          onClick={handleBookmarkToggle}
          disabled={pendingBookmark}
          className={`absolute top-5 right-5 z-20 flex h-8 w-8 items-center justify-center rounded-full border-2 border-ink shadow-brutal-xs hover:scale-105 transition-transform cursor-pointer disabled:opacity-60 ${
            isBookmarked ? 'bg-sunny' : 'bg-white'
          }`}
          aria-label="Bookmark companion"
        >
          <Bookmark className={`h-4 w-4 text-ink ${isBookmarked ? 'fill-ink' : ''}`} />
        </button>

        {/* Clean Bio (2 Lines) */}
        <p className="mt-3 font-body text-xs text-ink-soft leading-relaxed line-clamp-2 min-h-[2.25rem]">
          {companion.about || companion.tagline}
        </p>

        {/* Languages Row */}
        {companion.languages && companion.languages.length > 0 && (
          <div className="mt-2 flex items-center gap-1.5 text-xs font-bold text-ink-muted truncate">
            <Languages className="h-3.5 w-3.5 text-ink-muted shrink-0" />
            <span className="truncate">{companion.languages.join(' · ')}</span>
          </div>
        )}

        {/* Registered Hobbies & Hourly Rate Row */}
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1 min-w-0">
            {displayActivities.slice(0, 2).map((act) => (
              <span
                key={act.key}
                className="inline-flex items-center gap-1 rounded-lg border border-ink/20 bg-paper-deep px-2 py-0.5 text-[11px] font-bold text-ink"
              >
                <ActivityIcon slug={act.slug} size="xs" />
                <span className="truncate max-w-[90px]">{act.name}</span>
              </span>
            ))}
            {displayActivities.length > 2 && (
              <span className="rounded-lg border border-ink/20 bg-paper px-1.5 py-0.5 text-[10px] font-bold text-ink-muted">
                +{displayActivities.length - 2}
              </span>
            )}
          </div>

          <div className="text-right shrink-0">
            <span className="font-display text-sm sm:text-base font-black text-ink">
              {formatRupees(companion.hourlyRate)}
              <span className="text-[11px] font-bold text-ink-muted"> / hour</span>
            </span>
          </div>
        </div>
      </div>

      {/* Action Footer: + Compare & View Profile */}
      <div className="mt-4 pt-2.5 border-t border-ink/10 flex items-center gap-2">
        <button
          type="button"
          onClick={handleCompare}
          disabled={pendingCompare}
          className={`inline-flex items-center justify-center gap-1 rounded-xl border-2 border-ink px-3 py-2 font-display text-xs font-black shadow-brutal-xs transition-all cursor-pointer disabled:opacity-60 ${
            isCompared ? 'bg-[#D4F7A5] text-ink' : 'bg-white text-ink hover:bg-paper'
          }`}
        >
          {isCompared ? (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>Added</span>
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" />
              <span>Compare</span>
            </>
          )}
        </button>

        <Link
          href={`/companions/${companion.id}`}
          className="flex-1 inline-flex items-center justify-center rounded-xl border-2 border-ink bg-ink text-white py-2 px-3 font-display text-xs font-black shadow-brutal-xs hover:bg-black transition-all text-center"
        >
          <span>View profile</span>
        </Link>
      </div>
    </div>
  );
}
