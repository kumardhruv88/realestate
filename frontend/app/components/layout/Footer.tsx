import Link from 'next/link';

const columns = [
  {
    heading: 'Platform',
    links: [
      { label: 'Browse Properties', href: '/properties' },
      { label: 'Market Trends', href: '/market' },
      { label: 'Cities', href: '/cities' },
      { label: 'Talk to Elena', href: '/agent' },
    ],
  },
  {
    heading: 'Cities',
    links: [
      { label: 'Delhi NCR', href: '/cities/city-delhi' },
      { label: 'Mumbai', href: '/cities/city-mumbai' },
      { label: 'Bangalore', href: '/cities/city-bangalore' },
      { label: 'Hyderabad', href: '/cities/city-hyderabad' },
      { label: 'Pune', href: '/cities/city-pune' },
      { label: 'Chennai', href: '/cities/city-chennai' },
    ],
  },
  {
    heading: 'Resources',
    links: [
      { label: 'Home Loan Guide', href: '#' },
      { label: 'RERA Checker', href: '#' },
      { label: 'Property Calculator', href: '#' },
      { label: 'Investment Guide', href: '#' },
    ],
  },
  {
    heading: 'Follow',
    links: [
      { label: 'Instagram', href: '#' },
      { label: 'Twitter / X', href: '#' },
      { label: 'LinkedIn', href: '#' },
      { label: 'YouTube', href: '#' },
    ],
  },
];

export default function Footer() {
  return (
    <footer
      style={{
        backgroundColor: 'var(--bg-dark)',
        color: 'var(--white)',
        paddingTop: '80px',
        paddingBottom: '40px',
      }}
    >
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 2rem' }}>
        {/* Wordmark */}
        <div
          style={{
            textAlign: 'center',
            marginBottom: '64px',
            borderBottom: '1px solid rgba(255,255,255,0.1)',
            paddingBottom: '48px',
          }}
        >
          <span
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: 'clamp(3rem, 8vw, 6rem)',
              fontWeight: 700,
              color: 'var(--white)',
              letterSpacing: '-0.02em',
              display: 'block',
            }}
          >
            Elena.
          </span>
          <p
            className="section-label"
            style={{ color: 'rgba(255,255,255,0.35)', marginTop: '0.75rem' }}
          >
            India&apos;s Multilingual AI Property Advisor
          </p>
        </div>

        {/* Link Grid */}
        <div
          className="footer-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '2rem',
            marginBottom: '64px',
          }}
        >
          {columns.map((col) => (
            <div key={col.heading}>
              <p
                className="section-label"
                style={{ color: 'rgba(255,255,255,0.35)', marginBottom: '1.25rem' }}
              >
                {col.heading}
              </p>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      style={{
                        color: 'rgba(255,255,255,0.6)',
                        textDecoration: 'none',
                        fontFamily: 'var(--font-sans)',
                        fontSize: '0.875rem',
                        transition: 'color 0.2s ease',
                      }}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Bar */}
        <div
          style={{
            borderTop: '1px solid rgba(255,255,255,0.1)',
            paddingTop: '24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <p className="section-label" style={{ color: 'rgba(255,255,255,0.3)' }}>
            Â© 2024 Elena Technologies Pvt. Ltd.
          </p>
          <p className="section-label" style={{ color: 'rgba(255,255,255,0.3)' }}>
            Powered by AI. Built for India.
          </p>
        </div>
      </div>
    </footer>
  );
}
