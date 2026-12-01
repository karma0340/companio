'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { getGenderMeta, getHostInitial, isCustomHostPhoto } from '@/lib/avatar';

interface HostAvatarProps {
  name: string;
  avatarUrl?: string | null;
  gender?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'card';
  sizes?: string;
  priority?: boolean;
  showGenderPill?: boolean;
  className?: string;
  imgClassName?: string;
}

const TEXT_SIZES: Record<NonNullable<HostAvatarProps['size']>, string> = {
  xs: 'text-xs',
  sm: 'text-sm',
  md: 'text-lg',
  lg: 'text-2xl',
  xl: 'text-4xl sm:text-5xl',
  card: 'text-5xl sm:text-6xl',
};

export function HostAvatar({
  name,
  avatarUrl,
  gender,
  size = 'md',
  sizes,
  priority = false,
  showGenderPill = false,
  className = '',
  imgClassName = 'object-cover',
}: HostAvatarProps) {
  const validPhoto = isCustomHostPhoto(avatarUrl);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [avatarUrl]);

  const initial = getHostInitial(name);
  const genderMeta = getGenderMeta(gender);

  if (validPhoto && !failed && avatarUrl) {
    return (
      <Image
        src={avatarUrl}
        alt={name}
        fill
        priority={priority}
        sizes={sizes}
        className={imgClassName}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center bg-gradient-to-br ${genderMeta.gradientClass} select-none ${className}`}
      aria-label={`${name} (${genderMeta.label})`}
    >
      {size === 'card' ? (
        <div className="flex flex-col items-center gap-2.5 -translate-y-4">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl border-2 border-ink bg-white shadow-brutal-sm flex items-center justify-center">
            <span className={`font-display font-black text-ink leading-none ${TEXT_SIZES.card}`}>
              {initial}
            </span>
          </div>
          {showGenderPill && (
            <span
              className={`inline-flex items-center rounded-full border-2 border-ink px-3 py-0.5 font-display text-[11px] font-black uppercase tracking-wide shadow-brutal-xs ${genderMeta.pillClass}`}
            >
              {genderMeta.label}
            </span>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-1">
          <span className={`font-display font-black text-ink leading-none ${TEXT_SIZES[size]}`}>
            {initial}
          </span>
          {showGenderPill && (
            <span className="rounded-full border border-ink bg-white/90 px-2 py-0.5 font-display text-[10px] font-black uppercase text-ink leading-none">
              {genderMeta.label}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
