'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PhoneCall } from 'lucide-react';
import NRIToggle from '../../nri/NRIToggle';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { href: '/properties', label: 'Properties' },
    { href: '/cities', label: 'Cities' },
    { href: '/market', label: 'Market' },
    { href: '/agent', label: 'Live call' },
    { href: '/leads', label: 'Leads' },
    { href: '/ops', label: 'Operations' },
  ];

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname?.startsWith(href));

  return (
    <>
      <style>{`
        .navbar-links { display: flex; }
        .navbar-nri { display: flex; }
        .navbar-link { position: relative; padding: 6px 2px; font-size: 0.93rem; font-weight: 500; color: var(--text-muted); text-decoration: none; letter-spacing: -0.01em; transition: color .2s; }
        .navbar-link:hover, .navbar-link[data-active='true'] { color: var(--text-primary); }
        .navbar-link[data-active='true']::after { content: ''; position: absolute; left: 0; right: 0; bottom: -4px; height: 2px; border-radius: 2px; background: var(--text-primary); }
        @media (max-width: 900px) {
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
          padding: '10px clamp(10px, 1.6vw, 24px) 10px',
          // A cream backdrop behind the floating bar, so content scrolling up is
          // covered instead of peeking out above and around it.
          background: 'linear-gradient(180deg, var(--bg-primary) 0%, var(--bg-primary) 78%, rgba(242,237,230,0) 100%)',
          pointerEvents: 'none',
        }}
      >
        <nav
          style={{
            pointerEvents: 'auto',
            maxWidth: 1440,
            margin: '0 auto',
            padding: '0 10px 0 22px',
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderRadius: 999,
            background: scrolled ? 'rgba(255,255,255,0.86)' : 'rgba(255,255,255,0.72)',
            backdropFilter: 'blur(14px) saturate(140%)',
            WebkitBackdropFilter: 'blur(14px) saturate(140%)',
            boxShadow: scrolled ? 'var(--shadow-soft)' : '0 1px 2px rgba(60,40,20,0.04)',
            transition: 'background .3s ease, box-shadow .3s ease',
          }}
        >
          <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-primary)' }}>
            <span style={{ display: 'flex', width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 12, background: 'var(--text-accent)', color: 'var(--white)', fontSize: 17, fontWeight: 600 }}>E</span>
            <span style={{ fontSize: '1.3rem', fontWeight: 600, letterSpacing: '-0.035em' }}>
              Elena<span style={{ color: 'var(--text-accent)' }}> Realty</span>
            </span>
          </Link>

          <div className="navbar-links" style={{ alignItems: 'center', gap: '2.2rem' }}>
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href} className="navbar-link" data-active={isActive(link.href) ? 'true' : 'false'}>
                {link.label}
              </Link>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div className="navbar-nri">
              <NRIToggle />
            </div>
            <Link
              href="/agent"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '11px 20px', borderRadius: 999, background: '#F3E3D8', color: 'var(--text-primary)', fontSize: '0.93rem', fontWeight: 500, textDecoration: 'none', whiteSpace: 'nowrap' }}
            >
              <PhoneCall size={16} aria-hidden /> Talk to Elena
            </Link>
          </div>
        </nav>
      </header>
    </>
  );
}
