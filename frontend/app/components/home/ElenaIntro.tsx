'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import SectionLabel from '../ui/SectionLabel';

export default function ElenaIntro() {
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
        <SectionLabel sectionNumber="05" leftLabel="ELENA" rightLabel="YOUR AI ADVISOR" darkMode />

        <div
          className="elena-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '6rem',
            alignItems: 'center',
          }}
        >
          {/* Left: Text */}
          <motion.div
            initial={{ opacity: 0, y: 60 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
          >
            <h2
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: 'clamp(2.5rem, 4vw, 3.5rem)',
                fontWeight: 700,
                color: 'var(--white)',
                lineHeight: 1.1,
                marginBottom: '1.75rem',
              }}
            >
              Meet <em style={{ color: 'var(--text-accent)' }}>Elena.</em>
            </h2>

            <p
              style={{
                fontFamily: 'var(--font-sans)',
                fontSize: '1.05rem',
                color: 'rgba(242, 237, 230, 0.7)',
                lineHeight: 1.8,
                marginBottom: '2.5rem',
                maxWidth: '480px',
              }}
            >
              Not a chatbot. A property advisor who speaks your language â€”
              Hindi, English, Hinglish, Tamil, Punjabi, and more. Ask her
              about prices in Noida Sector 76. She&apos;ll ask you back what
              you actually need.
            </p>

            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '2.5rem' }}>
              {['Hindi', 'English', 'Hinglish', 'Tamil', 'Punjabi', 'Telugu'].map((lang) => (
                <span
                  key={lang}
                  style={{
                    fontFamily: 'var(--font-sans)',
                    fontSize: '0.7rem',
                    fontWeight: 500,
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    color: 'rgba(242, 237, 230, 0.5)',
                    border: '1px solid rgba(242, 237, 230, 0.15)',
                    padding: '0.35rem 0.75rem',
                    borderRadius: '1px',
                  }}
                >
                  {lang}
                </span>
              ))}
            </div>

            <Link href="/agent" className="btn btn-outlined-linen">
              Start talking â†’
            </Link>
          </motion.div>

          {/* Right: Waveform visualization */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '2rem',
            }}
          >
            <WaveformVisualization />
            <div style={{ textAlign: 'center' }}>
              <div
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: '1rem',
                  fontStyle: 'italic',
                  color: 'rgba(242, 237, 230, 0.5)',
                  marginBottom: '0.5rem',
                }}
              >
                &quot;Kaunsa area aapko pasand hai?&quot;
              </div>
              <span className="section-label" style={{ color: 'rgba(242, 237, 230, 0.25)' }}>
                Elena Â· Hindi Â· 0.3s response
              </span>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function WaveformVisualization() {
  const bars = Array.from({ length: 40 }, (_, i) => i);
  const heights = [
    12, 20, 35, 55, 40, 25, 60, 80, 65, 45,
    30, 50, 75, 90, 70, 55, 40, 65, 80, 95,
    85, 70, 55, 40, 60, 75, 55, 35, 50, 70,
    85, 65, 45, 30, 50, 40, 25, 15, 20, 10,
  ];

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '400px',
        padding: '2rem',
        border: '1px solid rgba(242, 237, 230, 0.1)',
        borderRadius: '2px',
        backgroundColor: 'rgba(255,255,255,0.03)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '3px',
          height: '80px',
          justifyContent: 'center',
        }}
      >
        {bars.map((i) => (
          <div
            key={i}
            style={{
              flex: 1,
              backgroundColor: 'var(--text-accent)',
              borderRadius: '1px',
              height: `${heights[i] || 10}%`,
              opacity: 0.7,
              animation: `wave-bar ${0.6 + (i % 5) * 0.2}s ease-in-out infinite alternate`,
              animationDelay: `${i * 0.04}s`,
            }}
          />
        ))}
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: '1.25rem',
          paddingTop: '1rem',
          borderTop: '1px solid rgba(242, 237, 230, 0.08)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div
            style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              backgroundColor: '#4CAF50',
              animation: 'orb-core 1.5s ease-in-out infinite',
            }}
          />
          <span className="section-label" style={{ color: 'rgba(242, 237, 230, 0.4)' }}>
            Live
          </span>
        </div>
        <span className="section-label" style={{ color: 'rgba(242, 237, 230, 0.25)' }}>
          Multilingual Â· Real-time
        </span>
      </div>
    </div>
  );
}
