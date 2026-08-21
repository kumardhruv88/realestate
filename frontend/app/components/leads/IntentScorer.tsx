'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Flame } from 'lucide-react';
import type { LeadScore } from '../../lib/types';

interface IntentScorerProps {
  score: LeadScore;
}

const RADIUS = 22;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function IntentScorer({ score }: IntentScorerProps) {
  const [expanded, setExpanded] = useState(false);

  const dashOffset = CIRCUMFERENCE - (score.score / 100) * CIRCUMFERENCE;
  const emoji = score.label === 'hot' ? '🔥' : score.label === 'warm' ? '⚡' : '❄';

  return (
    <div
      style={{ position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 150 }}
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
    >
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.92 }}
            transition={{ type: 'spring', damping: 22, stiffness: 300 }}
            style={{
              position: 'absolute',
              bottom: '72px',
              right: 0,
              width: '280px',
              backgroundColor: 'var(--bg-primary)',
              border: '1px solid var(--border)',
              padding: '1.5rem',
            }}
          >
            {/* Header */}
            <div style={{ marginBottom: '1.25rem' }}>
              <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.62rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                LEAD TEMPERATURE
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: '2.5rem', color: 'var(--text-primary)' }}>{score.score}</div>
                <div>
                  <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: score.color }}>
                    {emoji} {score.label === 'hot' ? 'HOT LEAD' : score.label === 'warm' ? 'WARM' : 'COLD'}
                  </div>
                  <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '2px' }}>out of 100</div>
                </div>
              </div>
            </div>

            {/* Signals */}
            {score.signals.length > 0 && (
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1rem', marginBottom: '1rem' }}>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.6rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>DETECTED SIGNALS</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {score.signals.map((signal, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Check size={11} color="var(--text-accent)" strokeWidth={2.5} />
                      <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.75rem', color: 'var(--text-primary)' }}>{signal}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Auto-notify */}
            {score.score > 66 && (
              <div style={{ backgroundColor: 'rgba(181, 72, 26, 0.08)', border: '1px solid rgba(181, 72, 26, 0.2)', padding: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Flame size={14} color="var(--text-accent)" />
                <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--text-accent)' }}>Auto-notifying broker</span>
              </div>
            )}

            {/* Empty state */}
            {score.signals.length === 0 && (
              <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Start the conversation to build your lead profile.
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main floating button */}
      <motion.div
        animate={{ scale: score.label === 'hot' ? [1, 1.05, 1] : 1 }}
        transition={{ duration: 2, repeat: Infinity }}
        style={{
          width: 60,
          height: 60,
          borderRadius: '50%',
          backgroundColor: 'var(--bg-primary)',
          border: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          boxShadow: score.label === 'hot' ? `0 0 20px rgba(181, 72, 26, 0.3)` : 'none',
          position: 'relative',
        }}
      >
        {/* SVG radial ring */}
        <svg width="60" height="60" style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)' }}>
          <circle cx="30" cy="30" r={RADIUS} fill="none" stroke="var(--border)" strokeWidth="3" />
          <motion.circle
            cx="30" cy="30" r={RADIUS}
            fill="none"
            stroke={score.color}
            strokeWidth="3"
            strokeLinecap="butt"
            strokeDasharray={CIRCUMFERENCE}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ type: 'spring', stiffness: 60, damping: 15 }}
          />
        </svg>
        <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.7rem', fontWeight: 700, color: score.color, zIndex: 1, lineHeight: 1, textAlign: 'center' }}>
          <span style={{ display: 'block', fontSize: '1rem' }}>{emoji}</span>
          <span style={{ fontSize: '0.65rem' }}>{score.score}</span>
        </span>
      </motion.div>
    </div>
  );
}
