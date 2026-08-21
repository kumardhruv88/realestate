'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import SectionLabel from '../ui/SectionLabel';
import { mockTestimonials } from '../../lib/mockData';

export default function TestimonialsSection() {
  const [current, setCurrent] = useState(0);

  const prev = () =>
    setCurrent((c) => (c === 0 ? mockTestimonials.length - 1 : c - 1));
  const next = () =>
    setCurrent((c) => (c === mockTestimonials.length - 1 ? 0 : c + 1));

  const testimonial = mockTestimonials[current];

  const navBtnStyle: React.CSSProperties = {
    width: '48px',
    height: '48px',
    border: '1px solid rgba(255,255,255,0.2)',
    backgroundColor: 'transparent',
    color: 'var(--white)',
    cursor: 'pointer',
    fontSize: '1rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '1px',
  };

  return (
    <section
      style={{
        backgroundColor: 'var(--bg-dark)',
        padding: '120px 2rem',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <SectionLabel sectionNumber="09" leftLabel="TESTIMONIALS" rightLabel="WHAT THEY SAY" darkMode />

        <div
          className="testimonials-layout"
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto',
            gap: '3rem',
            alignItems: 'center',
          }}
        >
          {/* Quote block */}
          <div style={{ minHeight: '200px' }}>
            <AnimatePresence mode="wait">
              <motion.div
                key={current}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
              >
                <div
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: '5rem',
                    lineHeight: 0.8,
                    color: 'var(--text-accent)',
                    marginBottom: '1rem',
                    opacity: 0.4,
                  }}
                >
                  &quot;
                </div>

                <blockquote
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: 'clamp(1.2rem, 2vw, 1.5rem)',
                    fontStyle: 'italic',
                    fontWeight: 400,
                    color: 'var(--white)',
                    lineHeight: 1.6,
                    marginBottom: '2rem',
                    maxWidth: '720px',
                  }}
                >
                  {testimonial.quote}
                </blockquote>

                <div>
                  <div
                    style={{
                      fontFamily: 'var(--font-sans)',
                      fontSize: '0.875rem',
                      fontWeight: 500,
                      color: 'var(--white)',
                      marginBottom: '0.2rem',
                    }}
                  >
                    {testimonial.name}
                  </div>
                  <div className="section-label" style={{ color: 'rgba(255,255,255,0.3)' }}>
                    {testimonial.location} · {testimonial.propertyType}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Navigation */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center' }}>
            <button onClick={prev} aria-label="Previous testimonial" style={navBtnStyle}>↑</button>
            <span className="section-label" style={{ color: 'rgba(255,255,255,0.25)' }}>
              {String(current + 1).padStart(2, '0')}/{String(mockTestimonials.length).padStart(2, '0')}
            </span>
            <button onClick={next} aria-label="Next testimonial" style={navBtnStyle}>↓</button>
          </div>
        </div>

        {/* Dot indicators */}
        <div style={{ display: 'flex', gap: '8px', marginTop: '3rem' }}>
          {mockTestimonials.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              aria-label={`Go to testimonial ${i + 1}`}
              style={{
                width: i === current ? '32px' : '8px',
                height: '2px',
                backgroundColor: i === current ? 'var(--text-accent)' : 'rgba(255,255,255,0.2)',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                padding: 0,
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
