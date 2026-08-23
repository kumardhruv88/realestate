'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';

export default function HeroSection() {
  return (
    <section
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--bg-primary)',
        display: 'flex',
        alignItems: 'center',
        position: 'relative',
        overflow: 'hidden',
        paddingTop: '72px',
      }}
    >
      {/* Section Label Row */}
      <div
        style={{
          position: 'absolute',
          top: '100px',
          left: 0,
          right: 0,
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '0 2rem',
          display: 'flex',
          justifyContent: 'space-between',
          width: '100%',
        }}
      >
        <span className="section-label" style={{ color: 'var(--text-muted)' }}>
          Â§ 01 / HERO
        </span>
        <span className="section-label" style={{ color: 'var(--text-muted)' }}>
          FIND YOUR HOME
        </span>
      </div>

      <div
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '0 2rem',
          width: '100%',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '4rem',
          alignItems: 'center',
        }}
        className="hero-grid"
      >
        {/* Left: Content */}
        <motion.div
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <h1
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: 'clamp(2.4rem, 4.5vw, 3.8rem)',
              fontWeight: 700,
              lineHeight: 1.1,
              color: 'var(--text-primary)',
              marginBottom: '1.75rem',
              letterSpacing: '-0.02em',
            }}
          >
            Find your{' '}
            <em style={{ color: 'var(--text-accent)', fontStyle: 'italic' }}>
              home,
            </em>
            <br />
            not just a house.
          </h1>

          <p
            style={{
              fontFamily: 'var(--font-sans)',
              fontSize: '1.05rem',
              color: 'var(--text-muted)',
              lineHeight: 1.7,
              maxWidth: '480px',
              marginBottom: '2.5rem',
            }}
          >
            Talk to Elena â€” India&apos;s first multilingual AI property advisor.
            Available in Hindi, English, and every language in between.
          </p>

          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <Link href="/agent" className="btn btn-rust">
              Talk to Elena â†’
            </Link>
            <Link href="/properties" className="btn btn-outlined-dark">
              Browse Properties â†’
            </Link>
          </div>

          {/* Trust signals */}
          <div
            style={{
              display: 'flex',
              gap: '2rem',
              marginTop: '3rem',
              paddingTop: '2rem',
              borderTop: '1px solid var(--border)',
              flexWrap: 'wrap',
            }}
          >
            {[
              { num: '12,000+', label: 'Verified Listings' },
              { num: '28', label: 'Cities' },
              { num: '4.9 â˜…', label: 'User Rating' },
            ].map((item) => (
              <div key={item.label}>
                <div
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: '1.4rem',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                  }}
                >
                  {item.num}
                </div>
                <div
                  className="section-label"
                  style={{ color: 'var(--text-muted)', marginTop: '0.2rem' }}
                >
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Right: Voice Orb */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '500px',
          }}
          className="hero-orb-container"
        >
          <VoiceOrb />
        </motion.div>
      </div>
    </section>
  );
}

function VoiceOrb() {
  const orbSize = 140;

  return (
    <div
      style={{
        position: 'relative',
        width: '400px',
        height: '400px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Outer rings */}
      {[380, 310, 240, 190].map((size, i) => (
        <div
          key={size}
          style={{
            position: 'absolute',
            width: `${size}px`,
            height: `${size}px`,
            borderRadius: '50%',
            border: `1px solid var(--text-accent)`,
            opacity: 0.08 + i * 0.04,
            animation: `orb-pulse${i % 3 === 0 ? '-3' : i % 3 === 2 ? '-2' : ''} ${2.5 + i * 0.6}s ease-in-out infinite`,
            animationDelay: `${i * 0.3}s`,
          }}
        />
      ))}

      {/* Mid glow ring */}
      <div
        style={{
          position: 'absolute',
          width: '170px',
          height: '170px',
          borderRadius: '50%',
          backgroundColor: 'var(--text-accent)',
          opacity: 0.08,
          animation: 'orb-pulse 2s ease-in-out infinite',
        }}
      />

      {/* Core orb */}
      <div
        style={{
          width: `${orbSize}px`,
          height: `${orbSize}px`,
          borderRadius: '50%',
          backgroundColor: 'var(--text-accent)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          animation: 'orb-core 2s ease-in-out infinite',
          boxShadow: '0 0 60px rgba(181, 72, 26, 0.3)',
          position: 'relative',
          zIndex: 2,
        }}
      >
        {/* Waveform inside orb */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            height: '50px',
          }}
        >
          {[1, 2, 3, 4, 5, 4, 3, 2, 1].map((_, i) => (
            <div
              key={i}
              style={{
                width: '4px',
                height: '8px',
                backgroundColor: 'rgba(255,255,255,0.9)',
                borderRadius: '2px',
                animation: `wave-bar ${0.8 + (i % 3) * 0.3}s ease-in-out infinite alternate`,
                animationDelay: `${i * 0.08}s`,
              }}
            />
          ))}
        </div>
      </div>

      {/* Label */}
      <div
        style={{
          position: 'absolute',
          bottom: '20px',
          textAlign: 'center',
        }}
      >
        <span className="section-label" style={{ color: 'var(--text-muted)' }}>
          Elena is listening
        </span>
      </div>
    </div>
  );
}
