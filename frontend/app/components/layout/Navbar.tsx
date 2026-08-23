'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import NRIToggle from '../../nri/NRIToggle';

const ElenaLogo3D = dynamic(() => import('../ui/ElenaLogo3D'), { ssr: false });


export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [logo3DReady, setLogo3DReady] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => { setLogo3DReady(true); }, []);

  const navLinks = [
    { href: '/properties', label: 'Properties' },
    { href: '/cities', label: 'Cities' },
    { href: '/market', label: 'Market' },
    { href: '/leads', label: 'Dashboard' },
    { href: '/agent', label: 'Agent' },
  ];

  return (
    <>
      <style>{`
        .navbar-links { display: flex; }
        .navbar-nri { display: flex; }
        @media (max-width: 768px) {
          .navbar-links { display: none !important; }
          .navbar-nri { display: none !important; }
        }
      `}</style>
      <header
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 100,
          transition: 'background-color 0.3s ease, border-bottom-color 0.3s ease',
          backgroundColor: scrolled ? 'var(--bg-primary)' : 'transparent',
          borderBottom: scrolled ? '1px solid var(--border)' : '1px solid transparent',
        }}
      >
        <nav
          style={{
            maxWidth: '1200px',
            margin: '0 auto',
            padding: '0 2rem',
            height: '72px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          {/* Logo â€” 3D when ready, fallback text */}
          <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', height: '52px' }}>
            {logo3DReady
              ? <ElenaLogo3D size={{ w: 120, h: 52 }} />
              : (
                <span style={{ fontFamily: 'var(--font-serif)', fontSize: '1.6rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                  Elena.
                </span>
              )
            }
          </Link>

          {/* Desktop Nav Links */}
          <div className="navbar-links" style={{ alignItems: 'center', gap: '2.5rem' }}>
            {navLinks.map(link => (
              <Link
                key={link.href}
                href={link.href}
                style={{
                  fontFamily: 'var(--font-sans)',
                  fontSize: '0.7rem',
                  fontWeight: 500,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: 'var(--text-muted)',
                  textDecoration: 'none',
                }}
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* Right side: NRI Toggle + CTA */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div className="navbar-nri">
              <NRIToggle />
            </div>
            <Link
              href="/agent"
              className="btn btn-outlined-dark"
              style={{ fontSize: '0.65rem', padding: '0.6rem 1.4rem', whiteSpace: 'nowrap' }}
            >
              Talk to Elena â†’
            </Link>
          </div>
        </nav>
      </header>
    </>
  );
}
