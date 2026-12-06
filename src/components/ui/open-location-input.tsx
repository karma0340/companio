'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Loader2, MapPin } from 'lucide-react';
import type { LocationSearchSuggestion } from '@/app/api/location/search/route';

interface OpenLocationInputProps {
  value: string;
  onChange: (value: string) => void;
  onSelectSuggestion?: (item: LocationSearchSuggestion) => void;
  mode: 'city' | 'place';
  cityContext?: string;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  showLeadingIcon?: boolean;
  required?: boolean;
}

export function OpenLocationInput({
  value,
  onChange,
  onSelectSuggestion,
  mode,
  cityContext,
  placeholder,
  className = '',
  inputClassName = '',
  showLeadingIcon = false,
  required = false,
}: OpenLocationInputProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<LocationSearchSuggestion[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const hasInteractedRef = useRef(false);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!hasInteractedRef.current) return;

    const query = (value || '').trim();
    if (mode === 'place' && query.length < 2) {
      setResults([]);
      return;
    }

    const controller = new AbortController();
    const tid = setTimeout(async () => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams({
          q: query,
          mode,
          ...(cityContext ? { city: cityContext } : {}),
        });
        const res = await fetch(`/api/location/search?${params.toString()}`, {
          signal: controller.signal,
          cache: 'no-store',
        });
        const data = await res.json();
        if (res.ok && Array.isArray(data?.results)) {
          setResults(data.results);
        }
      } catch {
        // ignore aborted or failed autocomplete calls cleanly
      } finally {
        setIsLoading(false);
      }
    }, 240);

    return () => {
      clearTimeout(tid);
      controller.abort();
    };
  }, [value, mode, cityContext]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {showLeadingIcon && (
        <MapPin className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
      )}
      <input
        type="text"
        required={required}
        value={value}
        onFocus={() => {
          hasInteractedRef.current = true;
          if (results.length > 0 || (mode === 'city' && !value.trim())) {
            setIsOpen(true);
          }
        }}
        onChange={(e) => {
          hasInteractedRef.current = true;
          onChange(e.target.value);
          setIsOpen(true);
        }}
        placeholder={placeholder}
        autoComplete="off"
        className={`${inputClassName} ${showLeadingIcon ? 'pl-9' : ''} pr-8`}
      />
      {isLoading && (
        <Loader2 className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 animate-spin text-ink-muted" />
      )}

      {isOpen && results.length > 0 && (
        <div className="absolute z-40 mt-1 w-full rounded-xl border-2 border-ink bg-white shadow-brutal max-h-52 overflow-y-auto">
          {results.map((item, idx) => (
            <button
              key={`${item.value}-${item.sublabel}-${idx}`}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                hasInteractedRef.current = false;
                onChange(item.value);
                onSelectSuggestion?.(item);
                setIsOpen(false);
              }}
              className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-paper border-b last:border-b-0 border-ink/10 cursor-pointer"
            >
              <span className="font-display font-black text-ink truncate">{item.label}</span>
              {item.sublabel && (
                <span className="text-[10px] font-bold text-ink-muted shrink-0 truncate max-w-[45%]">
                  {item.sublabel}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
