'use client';

import React, { useEffect, useState } from 'react';
import { Alignment, Fit, Layout, RuntimeLoader, useRive } from '@rive-app/react-canvas';

let wasmConfigured = false;
export function ensureLocalRiveWasm() {
  if (typeof window === 'undefined' || wasmConfigured) return;
  wasmConfigured = true;
  try {
    RuntimeLoader.setWasmUrl('/rive/rive.wasm');
    RuntimeLoader.awaitInstance().catch(() => {});
  } catch {
    // fallback cleanly if already initialized
  }
}

interface RivePlayerProps {
  src: string;
  stateMachines?: string | string[];
  animations?: string | string[];
  className?: string;
  style?: React.CSSProperties;
  fit?: 'contain' | 'cover' | 'fill';
  fallback?: React.ReactNode;
}

function RiveCanvasInner({
  src,
  stateMachines,
  animations,
  className = '',
  style,
  fit = 'contain',
  fallback,
}: RivePlayerProps) {
  const [hasError, setHasError] = useState(false);

  const riveFit =
    fit === 'cover' ? Fit.Cover : fit === 'fill' ? Fit.Fill : Fit.Contain;

  const { RiveComponent, rive } = useRive({
    src,
    ...(stateMachines ? { stateMachines } : {}),
    ...(animations ? { animations } : {}),
    autoplay: true,
    layout: new Layout({
      fit: riveFit,
      alignment: Alignment.Center,
    }),
    onLoadError: () => setHasError(true),
  });

  useEffect(() => {
    if (!rive) return;
    try {
      const machines = rive.stateMachineNames;
      if (!stateMachines && Array.isArray(machines) && machines.length > 0) {
        rive.play(machines[0]);
      } else {
        rive.play();
      }
    } catch {
      // Fallback gracefully if default animation already running
    }
  }, [rive, stateMachines]);

  if (hasError && fallback) {
    return <>{fallback}</>;
  }

  return (
    <div
      className={`relative flex items-center justify-center overflow-visible bg-transparent ${className}`}
      style={style}
      aria-hidden="true"
    >
      <RiveComponent className="h-full w-full block bg-transparent" />
    </div>
  );
}

/**
 * Client-only Rive canvas wrapper backed by local WASM with transparent surface and fixed sizing.
 */
export function RivePlayer(props: RivePlayerProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    ensureLocalRiveWasm();
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div
        className={`relative flex items-center justify-center overflow-visible bg-transparent ${props.className || ''}`}
        style={props.style}
        aria-hidden="true"
      >
        {props.fallback || null}
      </div>
    );
  }

  return <RiveCanvasInner {...props} />;
}
