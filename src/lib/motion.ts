import type { Transition, Variants } from 'framer-motion';

export const ANIME_POP_SPRING: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 24,
  mass: 0.8,
};

export const SOFT_SPRING: Transition = {
  type: 'spring',
  stiffness: 320,
  damping: 26,
  mass: 0.9,
};

export const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const EXIT_EASE: [number, number, number, number] = [0.4, 0, 1, 1];

export const REVEAL_TRANSITION: Transition = {
  duration: 0.36,
  ease: SMOOTH_EASE,
};

export const CLOSURE_TRANSITION: Transition = {
  duration: 0.16,
  ease: EXIT_EASE,
};

export const STAGGER_LIST: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.04,
    },
  },
};

export const STAGGER_ITEM: Variants = {
  hidden: {
    opacity: 0,
    y: 14,
    scale: 0.97,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: REVEAL_TRANSITION,
  },
};
