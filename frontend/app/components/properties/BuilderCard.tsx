'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, Star, ExternalLink } from 'lucide-react';
import type { Builder } from '../../lib/types';

interface BuilderCardProps {
  builder: Builder;
}

export default function BuilderCard({ builder }: BuilderCardProps) {
  const [expanded, setExpanded] = useState(false);

  const verdictColor = builder.verdict === 'trusted' ? 'var(--text-accent)' : builder.verdict === 'caution' ? '#D4922A' : '#1A1A18';
  const verdictBg = builder.verdict === 'trusted' ? 'rgba(181,72,26,0.1)' : builder.verdict === 'caution' ? 'rgba(212,146,42,0.1)' : 'rgba(26,26,24,0.07)';
  const verdictLabel = builder.verdict === 'trusted' ? 'TRUSTED' : builder.verdict === 'caution' ? 'CAUTION' : 'AVOID';

  return (
    <div style={{ border: '1px solid var(--border)', padding: '1.25rem', backgroundColor: 'var(--white)' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', marginBottom: '1rem' }}>
        {/* Avatar */}
        <div style={{ width: 40, height: 40, borderRadius: '50%', backgroundColor: 'var(--text-accent)', color: 'var(--white)', fontFamily: 'var(--font-serif)', fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          {builder.name[0]}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
            <span style={{ fontFamily: 'var(--font-serif)', fontSize: '1rem', color: 'var(--text-primary)' }}>{builder.name}</span>
            <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.6rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: verdictColor, backgroundColor: verdictBg, padding: '3px 8px' }}>
              {verdictLabel}
            </span>
          </div>
          {/* Stars */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '2px', marginBottom: '0.5rem' }}>
            {[1,2,3,4,5].map(i => (
              <Star key={i} size={12} fill={i <= Math.round(builder.rating) ? 'var(--text-accent)' : 'transparent'} color={i <= Math.round(builder.rating) ? 'var(--text-accent)' : 'var(--border)'} />
            ))}
            <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--text-primary)', marginLeft: '4px', fontWeight: 600 }}>{builder.rating}</span>
          </div>
          {/* Stats row */}
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            {[
              { val: builder.reraComplaints, label: 'RERA Complaints' },
              { val: `${builder.avgDelayMonths}mo`, label: 'Avg. Delay' },
              { val: builder.completedProjects, label: 'Projects Delivered' },
            ].map(s => (
              <span key={s.label} style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                <strong style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{s.val}</strong> {s.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Verdict summary */}
      <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.55, marginBottom: '0.75rem' }}>
        {builder.verdictReason}
      </div>

      {/* Expand toggle */}
      <button
        onClick={() => setExpanded(e => !e)}
        style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-primary)', background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}
      >
        View full report {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
      </button>

      {expanded && (
        <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
          {builder.positives.length > 0 && (
            <div style={{ marginBottom: '0.75rem' }}>
              <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.6rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>POSITIVES</div>
              {builder.positives.map((p, i) => (
                <div key={i} style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem', color: 'var(--text-primary)', display: 'flex', gap: '0.5rem', marginBottom: '0.25rem' }}>
                  <span style={{ color: 'var(--text-accent)' }}>✓</span> {p}
                </div>
              ))}
            </div>
          )}
          {builder.concerns.length > 0 && (
            <div style={{ marginBottom: '0.75rem' }}>
              <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.6rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>CONCERNS</div>
              {builder.concerns.map((c, i) => (
                <div key={i} style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem', color: '#D4922A', display: 'flex', gap: '0.5rem', marginBottom: '0.25rem' }}>
                  <span>⚠</span> {c}
                </div>
              ))}
            </div>
          )}
          <a href="https://rera.gov.in" target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--text-muted)', textDecoration: 'underline', textUnderlineOffset: '3px' }}>
            View RERA filings <ExternalLink size={11} />
          </a>
        </div>
      )}
    </div>
  );
}
