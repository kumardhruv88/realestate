'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import SectionLabel from '../ui/SectionLabel';
import { mockProperties } from '../../lib/mockData';
import type { Property } from '../../lib/types';

function PropertyCard({ property }: { property: Property }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 60 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
    >
      <Link href={`/property/${property.id}`} style={{ textDecoration: 'none', display: 'block' }}>
        <div className="property-card">
          {/* Image */}
          <div
            style={{
              position: 'relative',
              height: '220px',
              overflow: 'hidden',
              backgroundColor: '#e8e2da',
            }}
          >
            <img
              src={property.image}
              alt={property.title}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transition: 'transform 0.5s ease',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: '12px',
                left: '12px',
                backgroundColor: 'var(--bg-primary)',
                padding: '4px 10px',
                border: '1px solid var(--border)',
                borderRadius: '1px',
              }}
            >
              <span
                className="section-label"
                style={{ color: 'var(--text-primary)', fontSize: '0.6rem' }}
              >
                {property.status}
              </span>
            </div>
          </div>

          {/* Content */}
          <div style={{ padding: '1.25rem' }}>
            <span
              className="section-label"
              style={{ color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}
            >
              {property.location}
            </span>

            <h3
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: '1.1rem',
                fontWeight: 600,
                color: 'var(--text-primary)',
                marginBottom: '0.75rem',
                lineHeight: 1.3,
              }}
            >
              {property.title}
            </h3>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: '1.1rem',
                  fontWeight: 700,
                  color: 'var(--text-accent)',
                }}
              >
                {property.priceLabel}
              </span>
              <div className="section-label" style={{ color: 'var(--text-muted)' }}>
                {property.bhk} BHK · {property.area.toLocaleString('en-IN')} sq.ft.
              </div>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export default function FeaturedProperties({ properties = [] }: { properties?: Property[] }) {
  const displayProperties = properties.length > 0 ? properties : mockProperties;

  return (
    <section
      style={{
        backgroundColor: 'var(--bg-primary)',
        padding: '120px 2rem',
      }}
    >
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <SectionLabel sectionNumber="04" leftLabel="FEATURED" rightLabel="CURATED LISTINGS" />

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            marginBottom: '3rem',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <h2
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: 'clamp(2rem, 3.5vw, 3rem)',
              fontWeight: 700,
              color: 'var(--text-primary)',
              lineHeight: 1.1,
            }}
          >
            Properties, <em style={{ color: 'var(--text-accent)' }}>curated.</em>
          </h2>

          <Link href="/properties" className="btn btn-outlined-dark" style={{ flexShrink: 0 }}>
            View All →
          </Link>
        </div>

        <div
          className="properties-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '1.5rem',
          }}
        >
          {displayProperties.slice(0, 3).map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
      </div>
    </section>
  );
}
