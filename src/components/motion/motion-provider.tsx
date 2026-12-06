'use client';

import React, { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { ensureLocalRiveWasm } from '@/components/ui/rive-player';

export function MotionProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    ensureLocalRiveWasm();
  }, []);

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
