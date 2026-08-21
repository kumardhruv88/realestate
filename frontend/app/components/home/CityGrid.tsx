'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import SectionLabel from '../ui/SectionLabel';
import { mockCities } from '../../lib/mockData';

export default function CityGrid() {
  return (
    <section
      style={{
        backgroundColor: 'var(--bg-primary)',
        padding: '120px 2rem',
        borderTop: '1px solid var(--border)',
      }}
    >
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <SectionLabel sectionNumber="07" leftLabel="CITIES" rightLabel="WHERE WE OPERATE" />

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
            Cities, <em style={{ color: 'var(--text-accent)' }}>explored.</em>
          </h2>

          <Link href="/cities" className="btn btn-outlined-dark" style={{ flexShrink: 0 }}>
            All Cities →
          </Link>
        </div>

        <div
          className="city-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '1.5px',
            backgroundColor: 'var(--border)',
          }}
        >
          {mockCities.map((city, i) => (
            <motion.div
              key={city.id}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.08, ease: 'easeOut' }}
            >
              <Link href={`/cities/${city.id}`} style={{ textDecoration: 'none', display: 'block' }}>
                <div
                  style={{
                    position: 'relative',
                    height: '240px',
                    overflow: 'hidden',
                    cursor: 'pointer',
                  }}
                >
                  <img
                    src={city.image}
                    alt={city.name}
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
                      inset: 0,
                      background:
                        'linear-gradient(to top, rgba(26,26,24,0.85) 0%, rgba(26,26,24,0.2) 60%, transparent 100%)',
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      left: 0,
                      right: 0,
                      padding: '1.25rem',
                    }}
                  >
                    <h3
                      style={{
                        fontFamily: 'var(--font-serif)',
                        fontSize: '1.2rem',
                        fontWeight: 700,
                        color: 'var(--white)',
                        marginBottom: '0.25rem',
                      }}
                    >
                      {city.name}
                    </h3>
                    <span className="section-label" style={{ color: 'rgba(255,255,255,0.55)' }}>
                      {city.propertyCount.toLocaleString('en-IN')} properties
                    </span>
                    {city.trending && (
                      <span
                        style={{
                          marginLeft: '0.75rem',
                          fontFamily: 'var(--font-sans)',
                          fontSize: '0.6rem',
                          fontWeight: 500,
                          letterSpacing: '0.08em',
                          textTransform: 'uppercase',
                          color: 'var(--text-accent)',
                          backgroundColor: 'rgba(181, 72, 26, 0.15)',
                          padding: '2px 6px',
                          borderRadius: '1px',
                        }}
                      >
                        ↑ Trending
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
