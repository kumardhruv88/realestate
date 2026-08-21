'use client';

import { motion } from 'framer-motion';
import SectionLabel from '../ui/SectionLabel';
import { howItWorksSteps } from '../../lib/mockData';

export default function HowItWorks() {
  return (
    <section
      style={{
        backgroundColor: 'var(--bg-primary)',
        padding: '120px 2rem',
        borderTop: '1px solid var(--border)',
      }}
    >
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <SectionLabel sectionNumber="06" leftLabel="PROCESS" rightLabel="HOW IT WORKS" />

        <h2
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: 'clamp(2rem, 3.5vw, 3rem)',
            fontWeight: 700,
            color: 'var(--text-primary)',
            lineHeight: 1.1,
            marginBottom: '4rem',
          }}
        >
          How it <em style={{ color: 'var(--text-accent)' }}>works.</em>
        </h2>

        <div
          className="steps-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '1.5px',
            backgroundColor: 'var(--border)',
          }}
        >
          {howItWorksSteps.map((step, i) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 60 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.12, ease: 'easeOut' }}
              style={{
                backgroundColor: 'var(--bg-primary)',
                padding: '2.5rem 2rem',
                position: 'relative',
              }}
            >
              <div
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: '2.5rem',
                  fontWeight: 700,
                  color: 'var(--text-accent)',
                  lineHeight: 1,
                  marginBottom: '1.5rem',
                  opacity: 0.4,
                }}
              >
                {step.number}
              </div>

              <h3
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: '1.4rem',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginBottom: '0.75rem',
                }}
              >
                {step.title}
              </h3>

              <p
                style={{
                  fontFamily: 'var(--font-sans)',
                  fontSize: '0.9rem',
                  color: 'var(--text-muted)',
                  lineHeight: 1.7,
                }}
              >
                {step.description}
              </p>

              {i < howItWorksSteps.length - 1 && (
                <div
                  className="step-arrow"
                  style={{
                    position: 'absolute',
                    right: '-12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '24px',
                    height: '24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: 'var(--bg-primary)',
                    zIndex: 1,
                    color: 'var(--text-accent)',
                    fontSize: '0.9rem',
                  }}
                >
                  →
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
