'use client';

import { motion } from 'framer-motion';
import { useCompare } from '../context/CompareContext';
import Link from 'next/link';
import { ArrowLeft, Check, X, Star } from 'lucide-react';
import { getBuilderByName } from '../lib/builderData';

// Specs to compare
const SPECS = [
  { key: 'priceLabel', label: 'Price' },
  { key: 'pricePerSqft', label: 'â‚¹ per sq.ft', format: (v: number) => `â‚¹${v.toLocaleString('en-IN')}` },
  { key: 'area', label: 'Area', format: (v: number) => `${v.toLocaleString('en-IN')} sq.ft` },
  { key: 'bhk', label: 'Configuration', format: (v: number) => `${v} BHK` },
  { key: 'type', label: 'Property Type' },
  { key: 'floor', label: 'Floor' },
  { key: 'facing', label: 'Facing' },
  { key: 'status', label: 'Status' },
  { key: 'age', label: 'Possession' },
  { key: 'parking', label: 'Parking', format: (v: number) => `${v} Covered` },
  { key: 'builder', label: 'Builder' },
  { key: 'rera', label: 'RERA Number' },
  { key: 'verified', label: 'RERA Verified', format: (v: boolean) => v ? 'âœ“ Verified' : 'Not Verified' },
];

function getValue(prop: Record<string, unknown>, key: string, format?: (v: unknown) => string): string {
  const v = prop[key];
  if (v === undefined || v === null) return 'â€”';
  if (format) return format(v as never);
  return String(v);
}

function getBestIndex(props: Record<string, unknown>[], key: string): number {
  if (key === 'pricePerSqft' || key === 'price') {
    // lower is better
    const vals = props.map(p => Number(p[key]) || Infinity);
    const min = Math.min(...vals);
    return vals.findIndex(v => v === min);
  }
  if (key === 'area' || key === 'parking') {
    // higher is better
    const vals = props.map(p => Number(p[key]) || 0);
    const max = Math.max(...vals);
    return vals.findIndex(v => v === max);
  }
  return -1;
}

export default function ComparePage() {
  const { compareList, removeFromCompare, clearCompare } = useCompare();

  if (compareList.length === 0) {
    return (
      <div style={{ minHeight: '100vh', paddingTop: '72px', backgroundColor: 'var(--bg-primary)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2rem' }}>
        <div style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', color: 'var(--text-primary)' }}>No properties selected</div>
        <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.9rem', color: 'var(--text-muted)' }}>Add up to 3 properties from the listing page to compare.</p>
        <Link href="/properties" className="btn btn-outlined-dark" style={{ padding: '0.875rem 2rem' }}>Browse Properties</Link>
      </div>
    );
  }

  const propData = compareList.map(p => p as unknown as Record<string, unknown>);

  return (
    <div style={{ minHeight: '100vh', paddingTop: '72px', backgroundColor: 'var(--bg-primary)' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '4rem 2rem' }}>

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: '3rem' }}>
          <Link href="/properties" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--text-muted)', textDecoration: 'none', marginBottom: '1.5rem' }}>
            <ArrowLeft size={14} /> Back to Properties
          </Link>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div>
              <span className="section-label" style={{ display: 'block', marginBottom: '0.75rem' }}>Â§ COMPARE</span>
              <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(2rem, 4vw, 3rem)', color: 'var(--text-primary)', letterSpacing: '-0.02em', margin: 0 }}>
                Side-by-Side <em style={{ color: 'var(--text-accent)' }}>Analysis.</em>
              </h1>
            </div>
            <button onClick={clearCompare} style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--text-muted)', background: 'transparent', border: '1px solid var(--border)', padding: '0.6rem 1.25rem', cursor: 'pointer' }}>
              Clear All
            </button>
          </div>
        </motion.div>

        {/* Table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
            {/* Property header row */}
            <thead>
              <tr>
                <th style={{ width: '180px', padding: '1.5rem 1rem 1.5rem 0', verticalAlign: 'bottom', borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                  <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.6rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>SPEC</span>
                </th>
                {compareList.map((prop, i) => (
                  <th key={prop.id} style={{ padding: '0 1rem 1.5rem', verticalAlign: 'bottom', borderBottom: '2px solid var(--border)', textAlign: 'left', position: 'relative' }}>
                    <button onClick={() => removeFromCompare(prop.id)} style={{ position: 'absolute', top: 0, right: '1rem', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                      <X size={14} />
                    </button>
                    <img src={prop.image} alt={prop.title} style={{ width: '100%', height: 120, objectFit: 'cover', marginBottom: '0.75rem' }} />
                    <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.6rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-accent)', marginBottom: '0.25rem' }}>
                      â—† {prop.city}
                    </div>
                    <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1rem', color: 'var(--text-primary)', lineHeight: 1.3 }}>{prop.title}</div>
                  </th>
                ))}
                {/* Empty slots */}
                {Array.from({ length: 3 - compareList.length }).map((_, i) => (
                  <th key={`empty-${i}`} style={{ padding: '0 1rem 1.5rem', verticalAlign: 'bottom', borderBottom: '2px solid var(--border)' }}>
                    <div style={{ width: '100%', height: 120, border: '1px dashed var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.75rem' }}>
                      <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--border)' }}>+ Add Property</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {SPECS.map((spec, si) => {
                const bestIdx = getBestIndex(propData, spec.key);
                return (
                  <motion.tr
                    key={spec.key}
                    initial={{ opacity: 0, x: -16 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: si * 0.04 }}
                    style={{ borderBottom: '1px solid var(--border)' }}
                  >
                    {/* Label */}
                    <td style={{ padding: '1rem 1rem 1rem 0', fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                      {spec.label}
                    </td>
                    {/* Property values */}
                    {compareList.map((prop, pi) => {
                      const val = getValue(prop as unknown as Record<string, unknown>, spec.key, spec.format as ((v: unknown) => string));
                      const isBest = bestIdx === pi;
                      return (
                        <td key={prop.id} style={{ padding: '1rem', fontFamily: spec.key === 'priceLabel' ? 'var(--font-serif)' : 'var(--font-sans)', fontSize: spec.key === 'priceLabel' ? '1.1rem' : '0.88rem', color: isBest ? 'var(--text-accent)' : 'var(--text-primary)', fontWeight: isBest ? 700 : 400 }}>
                          {val}
                          {isBest && spec.key !== 'rera' && spec.key !== 'verified' && (
                            <span style={{ marginLeft: '6px', fontFamily: 'var(--font-sans)', fontSize: '0.58rem', fontWeight: 700, color: 'var(--text-accent)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>BEST</span>
                          )}
                        </td>
                      );
                    })}
                    {/* Empty slots */}
                    {Array.from({ length: 3 - compareList.length }).map((_, i) => (
                      <td key={`empty-${i}`} style={{ padding: '1rem' }} />
                    ))}
                  </motion.tr>
                );
              })}

              {/* Builder Rating row */}
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '1rem 1rem 1rem 0', fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Builder Rating</td>
                {compareList.map(prop => {
                  const builder = getBuilderByName(prop.builder);
                  return (
                    <td key={prop.id} style={{ padding: '1rem' }}>
                      {builder ? (
                        <div>
                          <div style={{ display: 'flex', gap: '2px', marginBottom: '4px' }}>
                            {[1,2,3,4,5].map(i => <Star key={i} size={11} fill={i <= Math.round(builder.rating) ? 'var(--text-accent)' : 'transparent'} color={i <= Math.round(builder.rating) ? 'var(--text-accent)' : 'var(--border)'} />)}
                            <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--text-primary)', marginLeft: '4px' }}>{builder.rating}</span>
                          </div>
                          <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', color: builder.verdict === 'trusted' ? 'var(--text-accent)' : builder.verdict === 'caution' ? '#D4922A' : '#B5481A' }}>
                            {builder.verdict.toUpperCase()}
                          </div>
                        </div>
                      ) : <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>N/A</span>}
                    </td>
                  );
                })}
                {Array.from({ length: 3 - compareList.length }).map((_, i) => <td key={i} style={{ padding: '1rem' }} />)}
              </tr>
            </tbody>
          </table>
        </div>

        {/* Elena CTA */}
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} style={{ marginTop: '4rem', backgroundColor: 'var(--bg-dark)', padding: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '2rem' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', color: 'var(--white)', marginBottom: '0.5rem' }}>Ask Elena to compare these â†’</div>
            <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.85rem', color: 'rgba(255,255,255,0.6)', margin: 0 }}>Get a personalised recommendation based on your budget, lifestyle, and investment goals.</p>
          </div>
          <Link href="/agent" style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', backgroundColor: 'var(--text-accent)', color: 'var(--white)', padding: '1rem 2.5rem', textDecoration: 'none' }}>
            Talk to Elena
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
