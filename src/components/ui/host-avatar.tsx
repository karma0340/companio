'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import {
  Coffee,
  Music,
  Compass,
  Camera,
  Sparkles,
  Headphones,
  Palette,
  BookOpen,
} from 'lucide-react';
import { getGenderMeta, getHostAvatarTheme, getHostInitial, isCustomHostPhoto } from '@/lib/avatar';

interface HostAvatarProps {
  name: string;
  avatarUrl?: string | null;
  gender?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'card';
  sizes?: string;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
}

const HOST_ICONS = [
  Music,
  Coffee,
  Compass,
  Camera,
  Sparkles,
  Headphones,
  Palette,
  BookOpen,
];

const ICON_SIZES: Record<NonNullable<HostAvatarProps['size']>, string> = {
  xs: 'h-3.5 w-3.5',
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-7 w-7',
  xl: 'h-10 w-10 sm:h-12 sm:w-12',
  card: 'h-11 w-11 sm:h-12 sm:w-12',
};

export function HostAvatar({
  name,
  avatarUrl,
  gender,
  size = 'md',
  sizes,
  priority = false,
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
  const theme = getHostAvatarTheme(name, gender);
  const IconComponent = HOST_ICONS[theme.iconIndex % HOST_ICONS.length];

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
      className={`relative w-full h-full flex items-center justify-center bg-gradient-to-br ${theme.backdropClass} select-none overflow-hidden ${className}`}
      aria-label={`${name} (${genderMeta.label})`}
    >
      {/* Subtle decorative radial orbs (pure CSS, zero blur filter lag) */}
      <span
        aria-hidden="true"
        className={`absolute -top-6 -left-6 w-28 h-28 rounded-full ${theme.accentDotClass}`}
      />
      <span
        aria-hidden="true"
        className={`absolute -bottom-8 -right-6 w-32 h-32 rounded-full ${theme.accentDotClass}`}
      />

      {size === 'card' ? (
        <div className="relative -translate-y-4">
          <div
            className={`w-24 h-24 sm:w-28 sm:h-28 rounded-3xl border-2 border-ink ${theme.tileBgClass} shadow-brutal flex items-center justify-center transition-transform duration-300 group-hover:scale-105`}
          >
            <IconComponent className={`${ICON_SIZES.card} text-ink`} strokeWidth={2.2} />
          </div>
          <span
            aria-hidden="true"
            className="absolute -top-2.5 -right-2.5 flex h-8 w-8 items-center justify-center rounded-xl border-2 border-ink bg-white font-display text-sm font-black text-ink shadow-brutal-xs"
          >
            {initial}
          </span>
        </div>
      ) : (
        <div
          className={`flex items-center justify-center w-full h-full ${theme.tileBgClass}`}
        >
          <IconComponent className={`${ICON_SIZES[size]} text-ink`} strokeWidth={2.2} />
        </div>
      )}
    </div>
  );
}
