'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { RivePlayer } from '@/components/ui/rive-player';
import { ANIME_POP_SPRING, CLOSURE_TRANSITION } from '@/lib/motion';

export type CelebrationVariant = 'default' | 'payment' | 'register' | 'meetup' | 'gift';

const CELEBRATION_EVENT = 'companio:celebrate';

const RIVE_BY_VARIANT: Record<CelebrationVariant, { src: string; badge: string; accent: string }> = {
  payment: {
    src: '/rive/congrats.riv',
    badge: 'Payment Confirmed',
    accent: 'bg-[#FFF3D6]/95',
  },
  gift: {
    src: '/rive/congrats.riv',
    badge: 'Reward Unlocked',
    accent: 'bg-[#FFE4F3]/95',
  },
  register: {
    src: '/rive/cloud-mascot.riv',
    badge: 'Welcome to Meetzy.club',
    accent: 'bg-[#E5DEFF]/95',
  },
  meetup: {
    src: '/rive/cloud-mascot.riv',
    badge: 'Meetup Confirmed',
    accent: 'bg-[#D4F7A5]/95',
  },
  default: {
    src: '/rive/congrats.riv',
    badge: 'Success',
    accent: 'bg-[#D4F7A5]/95',
  },
};

export function triggerCelebration(label?: string, variant?: CelebrationVariant) {
  if (typeof window === 'undefined') return;
  let resolved: CelebrationVariant = variant || 'default';
  if (!variant && label) {
    const low = label.toLowerCase();
    if (
      low.includes('coin') ||
      low.includes('paid') ||
      low.includes('payment') ||
      low.includes('inr') ||
      low.includes('topup') ||
      low.includes('₹')
    ) {
      resolved = 'payment';
    } else if (
      low.includes('welcome') ||
      low.includes('verified') ||
      low.includes('live') ||
      low.includes('register')
    ) {
      resolved = 'register';
    } else if (
      low.includes('meetup') ||
      low.includes('book') ||
      low.includes('accept') ||
      low.includes('scheduled') ||
      low.includes('complete')
    ) {
      resolved = 'meetup';
    }
  }
  window.dispatchEvent(
    new CustomEvent(CELEBRATION_EVENT, {
      detail: { label, variant: resolved },
    })
  );
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  color: string;
  alpha: number;
  shape: 'rect' | 'circle';
}

const PALETTE = ['#D4F7A5', '#FDE047', '#FF7AC6', '#C4B5FD', '#34D399', '#38BDF8'];

export function CelebrationOverlay() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef<number | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [banner, setBanner] = useState<{ text: string; variant: CelebrationVariant } | null>(null);

  const dismissBanner = () => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    setBanner(null);
  };

  useEffect(() => {
    const handleCelebrate = (e: Event) => {
      const custom = e as CustomEvent<{ label?: string; variant?: CelebrationVariant }>;
      const variant = custom.detail?.variant || 'default';
      if (custom.detail?.label) {
        setBanner({ text: custom.detail.label, variant });
        if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
        hideTimerRef.current = setTimeout(() => setBanner(null), 3200);
      }

      const canvas = canvasRef.current;
      if (!canvas) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const particles: Particle[] = [];
      const count = width < 640 ? 55 : 95;

      for (let i = 0; i < count; i++) {
        const fromLeft = i % 2 === 0;
        const originX = fromLeft ? width * 0.25 : width * 0.75;
        const originY = height * 0.45;
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.65;
        const speed = 5 + Math.random() * 9;

        particles.push({
          x: originX + (Math.random() - 0.5) * 80,
          y: originY + (Math.random() - 0.5) * 60,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.5,
          size: 5 + Math.random() * 6,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.18,
          color: PALETTE[i % PALETTE.length],
          alpha: 1,
          shape: i % 3 === 0 ? 'circle' : 'rect',
        });
      }

      if (animRef.current) {
        cancelAnimationFrame(animRef.current);
      }

      const start = performance.now();
      const duration = 2600;

      const tick = (now: number) => {
        const elapsed = now - start;
        ctx.clearRect(0, 0, width, height);

        let alive = false;
        for (const p of particles) {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.22;
          p.vx *= 0.99;
          p.rotation += p.vRot;

          if (elapsed > duration * 0.55) {
            p.alpha = Math.max(0, 1 - (elapsed - duration * 0.55) / (duration * 0.45));
          }

          if (p.alpha > 0.02 && p.y < height + 40) {
            alive = true;
            ctx.save();
            ctx.globalAlpha = p.alpha;
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rotation);
            ctx.fillStyle = p.color;
            ctx.strokeStyle = '#141414';
            ctx.lineWidth = 1;
            if (p.shape === 'circle') {
              ctx.beginPath();
              ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            } else {
              ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
              ctx.strokeRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
            }
            ctx.restore();
          }
        }

        if (alive && elapsed < duration + 200) {
          animRef.current = requestAnimationFrame(tick);
        } else {
          ctx.clearRect(0, 0, width, height);
          animRef.current = null;
        }
      };

      animRef.current = requestAnimationFrame(tick);
    };

    window.addEventListener(CELEBRATION_EVENT, handleCelebrate);
    return () => {
      window.removeEventListener(CELEBRATION_EVENT, handleCelebrate);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  const theme = banner ? RIVE_BY_VARIANT[banner.variant] : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[100] w-screen h-[100dvh]">
      <canvas ref={canvasRef} className="fixed inset-0 h-full w-full block pointer-events-none z-10" />
      <AnimatePresence>
        {banner && theme && (
          <motion.div
            key={banner.text}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: CLOSURE_TRANSITION }}
            transition={{ duration: 0.22 }}
            onClick={dismissBanner}
            className="pointer-events-auto fixed inset-0 z-20 flex flex-col items-center justify-center bg-paper/45 backdrop-blur-sm px-4 sm:px-6 cursor-pointer"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.82, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0, transition: ANIME_POP_SPRING }}
              exit={{ opacity: 0, scale: 0.9, y: 12, transition: CLOSURE_TRANSITION }}
              className="flex flex-col items-center justify-center text-center max-w-lg w-full gap-3 sm:gap-4"
            >
              {/* Borderless Transparent Floating Rive Character Stage */}
              <div className="h-44 w-44 sm:h-56 sm:w-56 md:h-64 md:w-64 lg:h-72 lg:w-72 flex items-center justify-center overflow-visible bg-transparent">
                <RivePlayer
                  src={theme.src}
                  className="h-full w-full"
                  fallback={<Sparkles className="h-16 w-16 text-ink" />}
                />
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full border-2 border-ink ${theme.accent} px-3.5 py-1 text-[11px] sm:text-xs font-black uppercase tracking-wider text-ink shadow-brutal-xs`}
              >
                <Sparkles className="h-3.5 w-3.5 text-ink" />
                <span>{theme.badge}</span>
              </span>

              <h2 className="font-display text-2xl sm:text-4xl md:text-5xl font-black text-ink tracking-tight leading-tight drop-shadow-[0_2px_0_rgba(255,248,238,0.9)]">
                {banner.text}
              </h2>

              <span className="text-[11px] sm:text-xs font-bold text-ink-soft">
                Tap anywhere to continue
              </span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
