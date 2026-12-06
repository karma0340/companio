'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { FilterBar } from '@/components/companion/filter-bar';
import { CompanionCard } from '@/components/companion/companion-card';
import { CompanionCardSkeleton } from '@/components/companion/companion-card-skeleton';
import { Companion, ActivityCategory } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { mapApiCompanionToCard } from '@/lib/companion-mapper';
import { Search, Loader2, ChevronDown } from 'lucide-react';
import { RevealCard } from '@/components/motion/anime-reveal';
import { RivePlayer } from '@/components/ui/rive-player';

const PAGE_SIZE = 12;

type HostGenderFilter = 'all' | 'female' | 'male';

interface ExploreClientProps {
  initialCompanions: Companion[];
  initialTotal: number;
  initialHasMore: boolean;
  initialCityCounts: Record<string, number>;
  initialCity: string;
  initialActivity: ActivityCategory | 'all';
  initialFreeToday: boolean;
  initialWeekendOnly?: boolean;
  initialGender?: HostGenderFilter;
  initialQuery: string;
}

export function ExploreClient({
  initialCompanions,
  initialTotal,
  initialHasMore,
  initialCityCounts,
  initialCity,
  initialActivity,
  initialFreeToday,
  initialWeekendOnly = false,
  initialGender = 'all',
  initialQuery,
}: ExploreClientProps) {
  const [selectedCity, setSelectedCity] = useState<string>(initialCity);
  const [selectedActivity, setSelectedActivity] = useState<ActivityCategory | 'all'>(initialActivity);
  const [freeTodayOnly, setFreeTodayOnly] = useState<boolean>(initialFreeToday);
  const [weekendOnly, setWeekendOnly] = useState<boolean>(initialWeekendOnly);
  const [selectedGender, setSelectedGender] = useState<HostGenderFilter>(initialGender);
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState<string>(initialQuery);

  const [companionsList, setCompanionsList] = useState<Companion[]>(initialCompanions);
  const [cityCounts, setCityCounts] = useState<Record<string, number>>(initialCityCounts);
  const [totalMatches, setTotalMatches] = useState<number>(initialTotal);
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(initialHasMore);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);

  const didMountRef = useRef(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
    }, 220);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const fetchCompanionsPage = useCallback(
    async (targetPage: number, append: boolean) => {
      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
      }

      try {
        const params = new URLSearchParams();
        params.set('page', String(targetPage));
        params.set('limit', String(PAGE_SIZE));
        if (selectedCity !== 'all') params.set('city', selectedCity);
        if (selectedActivity !== 'all') params.set('activity', selectedActivity);
        if (freeTodayOnly) params.set('freeToday', 'true');
        if (weekendOnly) params.set('weekendOnly', 'true');
        if (selectedGender !== 'all') params.set('gender', selectedGender);
        if (debouncedQuery) params.set('q', debouncedQuery);

        const res = await fetch(`/api/companions?${params.toString()}`, {
          cache: 'no-store',
        });
        const data = await res.json();

        if (res.ok && data.success && Array.isArray(data.companions)) {
          const mapped = data.companions.map(mapApiCompanionToCard);
          setCompanionsList((prev) => {
            if (!append) return mapped;
            const seen = new Set(prev.map((c) => c.id));
            const uniqueNext = mapped.filter((c: Companion) => !seen.has(c.id));
            return [...prev, ...uniqueNext];
          });
          setTotalMatches(Number(data.total ?? mapped.length));
          setHasMore(Boolean(data.hasMore));
          setPage(targetPage);
          if (data.cityCounts && typeof data.cityCounts === 'object') {
            setCityCounts(data.cityCounts);
          }
        }
      } catch (err) {
        console.error('Failed to load companions:', err);
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [selectedCity, selectedActivity, freeTodayOnly, weekendOnly, selectedGender, debouncedQuery]
  );

  // Skip initial fetch so SSR data stays visible immediately with zero layout shift
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    fetchCompanionsPage(1, false);
  }, [fetchCompanionsPage]);

  const handleReset = () => {
    setSelectedCity('all');
    setSelectedActivity('all');
    setFreeTodayOnly(false);
    setWeekendOnly(false);
    setSelectedGender('all');
    setSearchQuery('');
    setDebouncedQuery('');
  };

  return (
    <div className="min-h-screen flex flex-col bg-paper">
      <Navbar />

      <main className="flex-1 py-4 sm:py-10">
        <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 space-y-4 sm:space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
            <div>
              <div className="hidden sm:inline-flex items-center gap-1.5 mb-2">
                <Badge variant="lime" size="sm">
                  Verified Hosts
                </Badge>
                <Badge variant="lavender" size="sm">
                  100% Platonic
                </Badge>
              </div>
              <h1 className="font-display text-xl sm:text-4xl font-black text-ink tracking-tight">
                Explore Hosts
              </h1>
              <p className="hidden sm:block mt-1 font-body text-sm text-ink-soft max-w-2xl">
                Pick a city and activity, view verified profiles, and book safely with escrow protection.
              </p>
            </div>
            <span className="font-display text-[11px] sm:text-xs font-black uppercase text-ink-muted">
              <strong className="text-ink">{totalMatches}</strong> verified hosts
            </span>
          </div>

          <FilterBar
            selectedCity={selectedCity}
            selectedActivity={selectedActivity}
            freeTodayOnly={freeTodayOnly}
            weekendOnly={weekendOnly}
            selectedGender={selectedGender}
            searchQuery={searchQuery}
            onCityChange={setSelectedCity}
            onActivityChange={setSelectedActivity}
            onFreeTodayChange={setFreeTodayOnly}
            onWeekendOnlyChange={setWeekendOnly}
            onGenderChange={setSelectedGender}
            onSearchChange={setSearchQuery}
            onReset={handleReset}
            totalCount={totalMatches}
            cityCounts={cityCounts}
          />

          {isLoading ? (
            <div
              aria-label="Loading verified companions"
              className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-5"
            >
              {Array.from({ length: PAGE_SIZE }).map((_, idx) => (
                <CompanionCardSkeleton key={idx} />
              ))}
            </div>
          ) : companionsList.length > 0 ? (
            <div className="space-y-6 sm:space-y-8">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-5">
                {companionsList.map((companion, idx) => (
                  <RevealCard key={companion.id} index={idx}>
                    <CompanionCard
                      companion={companion}
                      priority={idx < 4}
                    />
                  </RevealCard>
                ))}
              </div>

              <div className="flex flex-col items-center justify-center gap-3 pt-2">
                <p className="font-display text-xs font-black uppercase tracking-wider text-ink-muted">
                  Showing {companionsList.length} of {totalMatches} hosts
                </p>

                {hasMore && (
                  <button
                    type="button"
                    disabled={isLoadingMore}
                    onClick={() => fetchCompanionsPage(page + 1, true)}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-ink bg-lime px-6 py-2.5 sm:py-3 font-display text-xs sm:text-sm font-black text-ink shadow-brutal hover:bg-sunny transition-all btn-press cursor-pointer disabled:opacity-50"
                  >
                    {isLoadingMore ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin text-ink" />
                        <span>Loading...</span>
                      </>
                    ) : (
                      <>
                        <span>Show More Hosts</span>
                        <ChevronDown className="h-4 w-4" />
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="py-10 sm:py-16 px-4 text-center space-y-4 max-w-md mx-auto">
              <div className="mx-auto flex h-36 w-36 sm:h-44 sm:w-44 items-center justify-center overflow-visible bg-transparent">
                <RivePlayer
                  src="/rive/standby-happy.riv"
                  className="h-full w-full"
                  fallback={<Search className="h-9 w-9 stroke-[2.25] text-ink" />}
                />
              </div>
              <h3 className="font-display text-lg sm:text-xl font-black text-ink">
                No hosts match these filters
              </h3>
              <p className="font-body text-xs sm:text-sm text-ink-soft">
                Clear filters or try another city or activity.
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-2 rounded-xl border-brutal bg-lime px-5 py-2.5 font-display text-xs font-black text-ink shadow-brutal-sm btn-press cursor-pointer"
              >
                <span>Reset Filters</span>
              </button>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
