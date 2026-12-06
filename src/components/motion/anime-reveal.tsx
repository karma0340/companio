'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ANIME_POP_SPRING, REVEAL_TRANSITION, SMOOTH_EASE } from '@/lib/motion';

interface SectionRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
  immediate?: boolean;
}

/**
 * GPU-composited section reveal using translate3d & opacity only (zero layout shift/jitter).
 */
export function SectionReveal({
  children,
  className = '',
  delay = 0,
  yOffset = 18,
  immediate = false,
}: SectionRevealProps) {
  if (immediate) {
    return (
      <motion.div
        initial={{ opacity: 0, y: yOffset }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.36, delay, ease: SMOOTH_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.38, delay, ease: SMOOTH_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface AnimeTextRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  as?: 'div' | 'h1' | 'h2' | 'h3' | 'p' | 'span';
  immediate?: boolean;
}

/**
 * Masked comic-style upward reveal for headings and hero lines without affecting layout metrics.
 */
export function AnimeTextReveal({
  children,
  className = '',
  delay = 0,
  as = 'div',
  immediate = false,
}: AnimeTextRevealProps) {
  const Tag = motion[as] as React.ElementType;

  return (
    <span className="block overflow-hidden">
      <Tag
        initial={{ opacity: 0, y: '28%' }}
        {...(immediate
          ? { animate: { opacity: 1, y: '0%' } }
          : {
              whileInView: { opacity: 1, y: '0%' },
              viewport: { once: true, amount: 0.25 },
            })}
        transition={{ duration: 0.42, delay, ease: SMOOTH_EASE }}
        className={className}
      >
        {children}
      </Tag>
    </span>
  );
}

interface PopBadgeProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  tiltDeg?: number;
}

/**
 * Playful anime/cartoon pop entrance for badges, stickers, and highlight chips.
 */
export function PopBadge({
  children,
  className = '',
  delay = 0,
  tiltDeg = 0,
}: PopBadgeProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.84, rotate: tiltDeg ? tiltDeg - 4 : -2 }}
      animate={{ opacity: 1, scale: 1, rotate: tiltDeg }}
      whileHover={{ scale: 1.04, rotate: tiltDeg ? tiltDeg + 1.5 : 1.5 }}
      whileTap={{ scale: 0.96 }}
      transition={{ ...ANIME_POP_SPRING, delay }}
      className={`inline-block ${className}`}
    >
      {children}
    </motion.div>
  );
}

interface RevealCardProps {
  children: React.ReactNode;
  className?: string;
  index?: number;
  maxStaggerIndex?: number;
}

export function RevealCard({
  children,
  className = '',
  index = 0,
  maxStaggerIndex = 7,
}: RevealCardProps) {
  const delay = Math.min(index, maxStaggerIndex) * 0.04;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ ...REVEAL_TRANSITION, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
