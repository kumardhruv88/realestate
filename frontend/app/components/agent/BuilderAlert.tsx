'use client';

import { AlertTriangle, ArrowRight } from 'lucide-react';
import type { Builder } from '../../lib/types';

interface BuilderAlertProps {
  builder: Builder;
  onViewAlternatives?: () => void;
}

export default function BuilderAlert({ builder, onViewAlternatives }: BuilderAlertProps) {
  const isAvoid = builder.verdict === 'avoid';
  const color = isAvoid ? '#B5481A' : '#D4922A';
  const bgColor = isAvoid ? 'rgba(181,72,26,0.06)' : 'rgba(212,146,42,0.06)';
  const borderColor = isAvoid ? 'rgba(181,72,26,0.4)' : '#D4922A';

  return (
    <div style={{
      borderLeft: `3px solid ${borderColor}`,
      backgroundColor: bgColor,
      padding: '0.875rem 1rem',
      maxWidth: '88%',
      marginBottom: '0.5rem',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem' }}>
        <AlertTriangle size={12} color={color} />
        <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color }}>
          Builder Alert
        </span>
      </div>
      <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.82rem', color: 'var(--text-primary)', lineHeight: 1.55, margin: '0 0 0.75rem' }}>
        <strong>{builder.name}</strong> has <strong>{builder.reraComplaints}</strong> RERA complaints and an average delivery delay of <strong>{builder.avgDelayMonths} months</strong>. {builder.verdictReason.split('.')[0]}.
      </p>
      {onViewAlternatives && (
        <button
          onClick={onViewAlternatives}
          style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 600, color, background: 'transparent', border: 'none', cursor: 'pointer', padding: 0, textDecoration: 'underline', textUnderlineOffset: '3px' }}
        >
          See safer alternatives <ArrowRight size={11} />
        </button>
      )}
    </div>
  );
}
