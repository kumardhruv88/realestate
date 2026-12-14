'use client';

import Link from 'next/link';
import { MapPin, BedDouble, Ruler, BadgeCheck } from 'lucide-react';
import type { Property } from '../../lib/types';

/** Compact listing card pinned under the line in which Elena talks about it. */
export default function PropertyBubbleCard({ property: p }: { property: Property }) {
  return (
    <Link
      href={`/property/${p.id}`}
      className="vc-card vc-rise"
      style={{
        display: 'grid',
        gridTemplateColumns: '112px minmax(0,1fr)',
        marginTop: 8,
        width: 'min(460px, 92%)',
        textDecoration: 'none',
        color: 'inherit',
        overflow: 'hidden',
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={p.image} alt="" style={{ width: 112, height: '100%', minHeight: 104, objectFit: 'cover' }} />
      <div style={{ padding: '10px 14px', minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontFamily: 'var(--font-serif)', fontWeight: 700, fontSize: '0.98rem', lineHeight: 1.2 }}>{p.title}</span>
          <span style={{ fontFamily: 'var(--font-serif)', fontWeight: 700, color: 'var(--text-accent)', whiteSpace: 'nowrap' }}>
            {p.priceLabel}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 4, fontSize: '0.74rem', color: 'var(--text-muted)' }}>
          <MapPin size={12} /> {p.location}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 8, fontSize: '0.72rem', color: 'var(--text-primary)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <BedDouble size={12} /> {p.bhk}BHK
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Ruler size={12} /> {p.area.toLocaleString('en-IN')} sq ft
          </span>
          <span style={{ color: 'var(--text-muted)' }}>₹{p.pricePerSqft.toLocaleString('en-IN')}/sq ft</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8 }}>
          <span className="vc-pill" style={{ padding: '1px 7px', fontSize: '0.6rem' }}>
            {p.status}
          </span>
          {p.verified ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: '0.64rem', color: 'var(--text-accent)' }}>
              <BadgeCheck size={12} /> RERA {p.rera}
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
