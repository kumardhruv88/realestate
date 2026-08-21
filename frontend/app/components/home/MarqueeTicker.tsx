'use client';

const tickerItems = [
  '2BHK', 'Luxury Villas', 'Commercial Plots', 'PG', 'Office Space',
  'Farmhouses', '3BHK', 'New Projects', 'Ready to Move', 'Studio Apartments',
  '4BHK Penthouses', 'Co-working Spaces', 'Independent Houses', 'Plots',
  'Builder Floors', 'Senior Living', 'Serviced Apartments', 'Warehouses',
];

export default function MarqueeTicker() {
  const doubled = [...tickerItems, ...tickerItems];

  return (
    <div
      style={{
        backgroundColor: 'var(--text-primary)',
        padding: '14px 0',
        overflow: 'hidden',
      }}
    >
      <div className="marquee-wrapper">
        <div className="marquee-track">
          {doubled.map((item, i) => (
            <span
              key={i}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '1.5rem',
                padding: '0 1.5rem',
                whiteSpace: 'nowrap',
              }}
            >
              <span
                className="section-label"
                style={{
                  color: 'rgba(242, 237, 230, 0.75)',
                  letterSpacing: '0.1em',
                }}
              >
                {item}
              </span>
              <span
                style={{
                  color: 'var(--text-accent)',
                  fontSize: '0.5rem',
                  lineHeight: 1,
                }}
              >
                ◆
              </span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
