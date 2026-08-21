'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { Property } from '../../lib/types';

interface PropertyCarouselProps {
  properties: Property[];
  label?: string;
  onBookVisit?: (prop: Property) => void;
  selectedPropertyId?: string | null;
  onPropertySelect?: (prop: Property) => void;
}

export default function PropertyCarousel({ properties, label, onBookVisit, selectedPropertyId, onPropertySelect }: PropertyCarouselProps) {
  if (!properties.length) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      style={{
        border: '1px solid var(--border)',
        background: 'white',
        margin: '8px 0 16px 0',
        width: '100%',
      }}
    >
      {/* Header */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '12px 16px', borderBottom: '1px solid var(--border)',
      }}>
        <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          {label || `Found ${properties.length} ${properties.length === 1 ? 'property' : 'properties'}`}
        </span>
        <Link href="/properties" style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', color: 'var(--text-accent)', textDecoration: 'none', letterSpacing: '0.05em' }}>
          View all →
        </Link>
      </div>

      {/* Scrollable cards */}
      <div className="prop-carousel-scroll">
        {properties.slice(0, 8).map((prop, i) => (
          <motion.div
            key={prop.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.08 }}
            style={{
              minWidth: '200px', maxWidth: '200px',
              border: `2px solid ${selectedPropertyId === prop.id ? 'var(--text-accent)' : 'var(--border)'}`,
              flexShrink: 0,
              cursor: 'pointer',
              transition: 'border-color 0.2s',
            }}
            onClick={() => onPropertySelect?.(prop)}
            onMouseEnter={e => { if (selectedPropertyId !== prop.id) e.currentTarget.style.borderColor = 'var(--text-accent)'; }}
            onMouseLeave={e => { if (selectedPropertyId !== prop.id) e.currentTarget.style.borderColor = 'var(--border)'; }}
          >
            {/* Image */}
            <div style={{ position: 'relative', height: '130px', overflow: 'hidden' }}>
              <img
                src={prop.images?.[0] || prop.image}
                alt={prop.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <div style={{
                position: 'absolute', top: 8, left: 8,
                background: prop.status === 'New Launch' ? 'var(--text-accent)' : 'var(--bg-dark)',
                color: 'white', fontSize: '0.6rem', fontFamily: 'var(--font-sans)',
                textTransform: 'uppercase', letterSpacing: '0.08em', padding: '3px 7px',
              }}>
                {prop.status === 'Ready to Move' ? 'READY' : prop.status === 'New Launch' ? 'NEW' : 'UC'}
              </div>
            </div>

            {/* Content */}
            <div style={{ padding: '12px' }}>
              <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>
                ◆ {prop.location}
              </div>
              <div style={{
                fontFamily: 'var(--font-serif)', fontSize: '0.88rem', color: 'var(--text-primary)',
                lineHeight: 1.3, marginBottom: '6px',
                display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
              }}>
                {prop.title}
              </div>
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1rem', color: 'var(--text-accent)', marginBottom: '4px' }}>
                {prop.priceLabel || (typeof prop.price === 'number' ? `₹${(prop.price/100000).toFixed(1)} Lakhs` : prop.price)}
              </div>
              <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                {typeof prop.area === 'number' ? prop.area.toLocaleString('en-IN') : prop.area} sqft · {prop.bhk}BHK
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border)', marginTop: '10px', paddingTop: '8px' }}>
                <Link href={`/property/${prop.id}`} 
                      onClick={(e) => e.stopPropagation()}
                      style={{ fontFamily: 'var(--font-sans)', fontSize: '0.62rem', color: 'var(--text-accent)', textDecoration: 'none', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  View →
                </Link>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onBookVisit?.(prop);
                  }}
                  style={{ fontFamily: 'var(--font-sans)', fontSize: '0.62rem', color: 'var(--text-primary)', background: 'transparent', border: 'none', cursor: 'pointer', textTransform: 'uppercase', letterSpacing: '0.08em' }}
                >
                  Book →
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
