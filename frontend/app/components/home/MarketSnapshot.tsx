'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import SectionLabel from '../ui/SectionLabel';
import { mockMarketTrends } from '../../lib/mockData';

export default function MarketSnapshot() {
  return (
    <section
      style={{
        backgroundColor: 'var(--bg-primary)',
        padding: '120px 2rem',
        borderTop: '1px solid var(--border)',
      }}
    >
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <SectionLabel sectionNumber="08" leftLabel="MARKET" rightLabel="SNAPSHOT" />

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
            The market, <em style={{ color: 'var(--text-accent)' }}>right now.</em>
          </h2>

          <Link href="/market" className="btn btn-outlined-dark" style={{ flexShrink: 0 }}>
            Full Market Report →
          </Link>
        </div>

        <div
          className="market-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '1px',
            backgroundColor: 'var(--border)',
          }}
        >
          {mockMarketTrends.map((trend, i) => (
            <motion.div
              key={trend.id}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.15, ease: 'easeOut' }}
              style={{
                backgroundColor: 'var(--bg-primary)',
                padding: '2.5rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: '1.5rem',
                }}
              >
                <span className="section-label" style={{ color: 'var(--text-muted)', maxWidth: '60%' }}>
                  {trend.title}
                </span>
                <span
                  style={{
                    fontFamily: 'var(--font-sans)',
                    fontSize: '0.65rem',
                    fontWeight: 500,
                    letterSpacing: '0.08em',
                    color: trend.changePositive ? '#3a8f5a' : '#c0392b',
                    backgroundColor: trend.changePositive ? 'rgba(58, 143, 90, 0.1)' : 'rgba(192, 57, 43, 0.1)',
                    padding: '3px 8px',
                    borderRadius: '1px',
                  }}
                >
                  {trend.change}
                </span>
              </div>

              <div
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: 'clamp(1.5rem, 2.5vw, 2rem)',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginBottom: '1rem',
                  lineHeight: 1.1,
                }}
              >
                {trend.value}
              </div>

              <p
                style={{
                  fontFamily: 'var(--font-sans)',
                  fontSize: '0.875rem',
                  color: 'var(--text-muted)',
                  lineHeight: 1.65,
                  marginBottom: '1.5rem',
                }}
              >
                {trend.description}
              </p>

              {trend.topAreas && (
                <div>
                  <span
                    className="section-label"
                    style={{ color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}
                  >
                    Top Areas
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    {trend.topAreas.map((area) => (
                      <div key={area} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ color: 'var(--text-accent)', fontSize: '0.5rem' }}>◆</span>
                        <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {area}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
