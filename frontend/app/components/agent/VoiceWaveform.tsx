'use client';

import { motion } from 'framer-motion';

export type AgentState = 'idle' | 'listening' | 'speaking' | 'processing';

interface VoiceWaveformProps {
  state: AgentState;
}

const BAR_COUNT = 35;

// Pre-generate stable bar configs to avoid re-render flicker
const barConfigs = Array.from({ length: BAR_COUNT }, (_, i) => ({
  baseHeight: 6 + Math.random() * 6,
  phase: (i / BAR_COUNT) * Math.PI * 2,
  rand1: Math.random() * 80 + 20,
  rand2: Math.random() * 80 + 20,
  rand3: Math.random() * 80 + 20,
  rand4: Math.random() * 80 + 20,
}));

export default function VoiceWaveform({ state }: VoiceWaveformProps) {
  const getBarAnimation = (i: number) => {
    const cfg = barConfigs[i];
    switch (state) {
      case 'idle':
        return {
          height: [cfg.baseHeight, cfg.baseHeight + 6, cfg.baseHeight],
          transition: { duration: 3, repeat: Infinity, delay: i * 0.06, ease: 'easeInOut' },
        };
      case 'listening':
        return {
          height: [12, 28 + Math.sin(cfg.phase) * 12, 12],
          transition: { duration: 1.4, repeat: Infinity, delay: i * 0.04, ease: 'easeInOut' },
        };
      case 'speaking':
        return {
          height: [cfg.rand1, cfg.rand2, cfg.rand3, cfg.rand4],
          transition: { duration: 0.9 + Math.random() * 0.4, repeat: Infinity, repeatType: 'mirror' as const, ease: 'easeInOut', delay: i * 0.025 },
        };
      case 'processing': {
        const segment = Math.floor(i / 5) % 7;
        return {
          height: [6, 60, 6],
          transition: { duration: 0.7, repeat: Infinity, delay: segment * 0.1, ease: 'easeInOut' },
        };
      }
    }
  };

  const getColor = () => {
    if (state === 'speaking') return '#B5481A';
    if (state === 'listening') return '#22C55E';
    if (state === 'processing') return '#8B7355';
    return '#6B6560';
  };

  const getOpacity = (i: number) => {
    if (state === 'idle') return 0.35;
    if (state === 'processing') {
      const center = BAR_COUNT / 2;
      return 0.3 + 0.7 * (1 - Math.abs(i - center) / center);
    }
    return 0.85;
  };

  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      gap: '3px', height: '140px', width: '100%', position: 'relative',
    }}>
      {/* Subtle center glow for speaking state */}
      {state === 'speaking' && (
        <div style={{
          position: 'absolute', inset: 0, borderRadius: '50%',
          background: 'radial-gradient(ellipse at center, rgba(181,72,26,0.06) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />
      )}
      {Array.from({ length: BAR_COUNT }).map((_, i) => (
        <motion.div
          key={i}
          animate={getBarAnimation(i) as any}
          style={{
            width: i === Math.floor(BAR_COUNT / 2) ? '5px' : '3.5px',
            backgroundColor: getColor(),
            borderRadius: '3px',
            opacity: getOpacity(i),
            transformOrigin: 'center',
          }}
        />
      ))}
    </div>
  );
}
