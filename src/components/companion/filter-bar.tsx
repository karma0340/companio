'use client';

import React, { useState } from 'react';
import {
  Search,
  MapPin,
  Sparkles,
  CalendarDays,
  X,
  ShieldCheck,
  Users,
  SlidersHorizontal,
} from 'lucide-react';
import { ACTIVITIES } from '@/lib/data/activities';
import { CITIES } from '@/lib/data/cities';
import { ActivityCategory } from '@/lib/types';
import { ActivityIcon } from '@/components/ui/activity-icon';
import { StatusPulse } from '@/components/ui/status-pulse';
import { AnimeCollapse } from '@/components/motion/anime-overlay';

type HostGenderFilter = 'all' | 'female' | 'male';

interface FilterBarProps {
  selectedCity: string;
  onCityChange: (city: string) => void;
  selectedActivity: ActivityCategory | 'all';
  onActivityChange: (activity: ActivityCategory | 'all') => void;
  freeTodayOnly: boolean;
  onFreeTodayChange: (val: boolean) => void;
  weekendOnly: boolean;
  onWeekendOnlyChange: (val: boolean) => void;
  selectedGender: HostGenderFilter;
  onGenderChange: (val: HostGenderFilter) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onReset: () => void;
  totalCount: number;
  cityCounts?: Record<string, number>;
}

export function FilterBar({
  selectedCity,
  onCityChange,
  selectedActivity,
  onActivityChange,
  freeTodayOnly,
  onFreeTodayChange,
  weekendOnly,
  onWeekendOnlyChange,
  selectedGender,
  onGenderChange,
  searchQuery,
  onSearchChange,
  onReset,
  cityCounts,
}: FilterBarProps) {
  const [showFilters, setShowFilters] = useState(false);

  const extraFiltersCount =
    (freeTodayOnly ? 1 : 0) +
    (weekendOnly ? 1 : 0) +
    (selectedGender !== 'all' ? 1 : 0);

  const hasActiveFilters =
    selectedCity !== 'all' ||
    selectedActivity !== 'all' ||
    extraFiltersCount > 0 ||
    searchQuery.trim().length > 0;

  return (
    <div className="space-y-2.5 rounded-2xl border-2 border-ink bg-white p-2.5 sm:p-4 shadow-brutal-sm">
      {/* Compact Row 1: Search + City + Filters Toggle */}
      <div className="grid grid-cols-12 gap-2">
        <div className="relative col-span-12 sm:col-span-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search name, city, activity..."
            className="w-full rounded-xl border-2 border-ink bg-paper-deep/40 pl-8 pr-8 py-2 font-body text-xs sm:text-sm font-semibold text-ink placeholder:text-ink-muted/70 focus:bg-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="relative col-span-8 sm:col-span-4">
          <MapPin className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-muted pointer-events-none" />
          <select
            value={selectedCity}
            onChange={(e) => onCityChange(e.target.value)}
            className="w-full rounded-xl border-2 border-ink bg-white pl-7 pr-6 py-2 font-display text-xs sm:text-sm font-extrabold text-ink focus:outline-none appearance-none cursor-pointer truncate"
          >
            <option value="all">All Cities</option>
            {CITIES.map((c) => {
              const count = cityCounts ? (cityCounts[c.slug] ?? 0) : c.activeCount;
              return (
                <option key={c.slug} value={c.slug}>
                  {c.name} ({count})
                </option>
              );
            })}
            {cityCounts &&
              Object.entries(cityCounts)
                .filter(([slug, cnt]) => cnt > 0 && !CITIES.some((c) => c.slug === slug))
                .map(([slug, cnt]) => (
                  <option key={slug} value={slug}>
                    {slug
                      .split('-')
                      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                      .join(' ')}{' '}
                    ({cnt})
                  </option>
                ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowFilters((v) => !v)}
          className={`col-span-4 sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-ink px-2.5 py-2 font-display text-xs font-black transition cursor-pointer ${
            showFilters || extraFiltersCount > 0
              ? 'bg-sunny text-ink shadow-brutal-xs'
              : 'bg-paper text-ink hover:bg-paper-deep'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
          <span>Filters</span>
          {extraFiltersCount > 0 && (
            <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-ink px-1 text-[10px] font-black text-white">
              {extraFiltersCount}
            </span>
          )}
        </button>
      </div>

      {/* Collapsible Extra Filters with smooth open & closure animation */}
      <AnimeCollapse isOpen={showFilters}>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-ink/15">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onFreeTodayChange(!freeTodayOnly)}
              className={`inline-flex items-center gap-1.5 rounded-full border-2 border-ink px-3 py-1 font-display text-[11px] font-black transition cursor-pointer ${
                freeTodayOnly ? 'bg-lime text-ink shadow-brutal-xs' : 'bg-white text-ink-soft'
              }`}
            >
              <StatusPulse size="xs" status="active" />
              <span>Free Today</span>
            </button>

            <button
              type="button"
              onClick={() => onWeekendOnlyChange(!weekendOnly)}
              className={`inline-flex items-center gap-1 rounded-full border-2 border-ink px-3 py-1 font-display text-[11px] font-black transition cursor-pointer ${
                weekendOnly ? 'bg-sunny text-ink shadow-brutal-xs' : 'bg-white text-ink-soft'
              }`}
            >
              <CalendarDays className="h-3 w-3" />
              <span>Weekend</span>
            </button>

            <button
              type="button"
              onClick={() => onGenderChange('all')}
              className={`inline-flex items-center gap-1 rounded-full border-2 border-ink px-3 py-1 font-display text-[11px] font-black transition cursor-pointer ${
                selectedGender === 'all' ? 'bg-ink text-white' : 'bg-white text-ink-soft'
              }`}
            >
              <Users className="h-3 w-3" />
              <span>All</span>
            </button>

            <button
              type="button"
              onClick={() => onGenderChange(selectedGender === 'female' ? 'all' : 'female')}
              className={`inline-flex items-center gap-1 rounded-full border-2 border-ink px-3 py-1 font-display text-[11px] font-black transition cursor-pointer ${
                selectedGender === 'female' ? 'bg-pink text-ink shadow-brutal-xs' : 'bg-white text-ink-soft'
              }`}
            >
              <ShieldCheck className="h-3 w-3" />
              <span>Women</span>
            </button>

            <button
              type="button"
              onClick={() => onGenderChange(selectedGender === 'male' ? 'all' : 'male')}
              className={`inline-flex items-center gap-1 rounded-full border-2 border-ink px-3 py-1 font-display text-[11px] font-black transition cursor-pointer ${
                selectedGender === 'male' ? 'bg-sky text-ink shadow-brutal-xs' : 'bg-white text-ink-soft'
              }`}
            >
              <Users className="h-3 w-3" />
              <span>Men</span>
            </button>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="font-display text-[11px] font-black text-danger hover:underline cursor-pointer"
            >
              Reset All
            </button>
          )}
        </div>
      </AnimeCollapse>

      {/* Compact Single-Row Horizontal Scroll Activity Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
        <button
          type="button"
          onClick={() => onActivityChange('all')}
          className={`shrink-0 inline-flex items-center gap-1 rounded-full border-2 border-ink px-2.5 py-1 font-display text-[11px] font-black transition cursor-pointer ${
            selectedActivity === 'all'
              ? 'bg-ink text-white'
              : 'bg-paper text-ink hover:bg-paper-deep'
          }`}
        >
          <Sparkles className="h-3 w-3 text-sunny" />
          <span>All</span>
        </button>

        {ACTIVITIES.map((act) => {
          const isSelected = selectedActivity === act.slug;
          return (
            <button
              key={act.slug}
              type="button"
              onClick={() => onActivityChange(act.slug)}
              className={`shrink-0 inline-flex items-center gap-1 rounded-full border-2 border-ink px-2.5 py-1 font-display text-[11px] font-bold transition cursor-pointer ${
                isSelected
                  ? 'bg-sunny text-ink shadow-brutal-xs font-black'
                  : 'bg-white text-ink hover:bg-paper-deep'
              }`}
            >
              <ActivityIcon slug={act.slug} size="xs" />
              <span>{act.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
