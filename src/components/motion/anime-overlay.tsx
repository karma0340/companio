'use client';

import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ANIME_POP_SPRING, CLOSURE_TRANSITION, REVEAL_TRANSITION } from '@/lib/motion';

interface AnimeModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
  zIndexClass?: string;
  containerClassName?: string;
}

/**
 * Shared cartoon-pop modal shell with smooth backdrop fade and crisp AnimatePresence closure.
 */
export function AnimeModal({
  isOpen,
  onClose,
  children,
  maxWidthClass = 'max-w-md',
  zIndexClass = 'z-50',
  containerClassName = '',
}: AnimeModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="anime-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: CLOSURE_TRANSITION }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className={`fixed inset-0 ${zIndexClass} flex items-center justify-center bg-ink/55 backdrop-blur-[2px] p-4`}
        >
          <motion.div
            key="anime-modal-card"
            initial={{ opacity: 0, scale: 0.9, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: ANIME_POP_SPRING }}
            exit={{ opacity: 0, scale: 0.93, y: 10, transition: CLOSURE_TRANSITION }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${maxWidthClass} ${containerClassName}`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface AnimeCollapseProps {
  isOpen: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * GPU-friendly expand and closure block using transform & opacity inside AnimatePresence.
 */
export function AnimeCollapse({ isOpen, children, className = '' }: AnimeCollapseProps) {
  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: -8, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1, transition: REVEAL_TRANSITION }}
          exit={{ opacity: 0, y: -6, scale: 0.985, transition: CLOSURE_TRANSITION }}
          className={`origin-top ${className}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
