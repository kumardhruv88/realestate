'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Building2, User, Users } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function MobileNav() {
  const pathname = usePathname();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth <= 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  if (!isMobile) return null;

  const links = [
    { href: '/', label: 'HOME', icon: Home },
    { href: '/properties', label: 'PROPERTIES', icon: Building2 },
    { href: '/agent', label: 'ELENA', icon: User },
    { href: '/leads', label: 'LEADS', icon: Users },
  ];

  return (
    <div style={{
      position: 'fixed',
      bottom: 0, left: 0, right: 0,
      backgroundColor: 'var(--bg-primary)',
      borderTop: '1px solid var(--border)',
      display: 'flex',
      justifyContent: 'space-around',
      alignItems: 'center',
      padding: '12px 0',
      paddingBottom: 'calc(12px + env(safe-area-inset-bottom))',
      zIndex: 9998
    }}>
      {links.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || (href !== '/' && pathname.startsWith(href));
        return (
          <Link key={href} href={href} style={{ 
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px',
            textDecoration: 'none', color: active ? 'var(--text-accent)' : 'var(--text-muted)'
          }}>
            <Icon size={20} strokeWidth={active ? 2.5 : 2} />
            <span style={{ 
              fontFamily: 'var(--font-sans)', 
              fontSize: '0.6rem', 
              fontWeight: active ? 700 : 500,
              letterSpacing: '0.05em' 
            }}>
              {label}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
