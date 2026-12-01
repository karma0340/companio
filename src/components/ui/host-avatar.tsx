'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { getGenderMeta, getHostAvatarBackground, getHostInitial, isCustomHostPhoto } from '@/lib/avatar';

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

const LETTER_SIZES: Record<NonNullable<HostAvatarProps['size']>, string> = {
  xs: 'text-xs',
  sm: 'text-sm',
  md: 'text-xl',
  lg: 'text-3xl',
  xl: 'text-5xl sm:text-6xl',
  card: 'text-8xl sm:text-9xl -translate-y-4',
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
  const gradientBg = getHostAvatarBackground(name, gender);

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
      className={`w-full h-full flex items-center justify-center select-none ${className}`}
      style={{ background: gradientBg }}
      aria-label={`${name} (${genderMeta.label})`}
    >
      <span
        className={`font-display font-black text-white leading-none tracking-tight ${LETTER_SIZES[size]}`}
      >
        {initial}
      </span>
    </div>
  );
}
