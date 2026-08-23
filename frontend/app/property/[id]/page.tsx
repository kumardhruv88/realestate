"use client";

import { useState, useEffect } from 'react';
import { Mic2, Search, TrendingUp, Home, Calculator } from 'lucide-react';
import Link from 'next/link';
import FilterBar from '../../components/properties/FilterBar';
import PropertyGrid from '../../components/properties/PropertyGrid';
import NotificationManager from '../../components/properties/NotificationManager';
import SectionLabel from '../../components/ui/SectionLabel';
import { useProperties } from "../../lib/hooks/useProperties";
import { Loader } from "../../components/ui/Loader";

// Quick EMI calculator
function EMICalc() {
  const [price, setPrice] = useState('');
  const emi = price ? Math.round((parseFloat(price.replace(/,/g, '')) * 0.0085 * Math.pow(1.0085, 240)) / (Math.pow(1.0085, 240) - 1)) : 0;

  return (
    <div style={{ border: '1px solid var(--border)', padding: '20px', marginTop: '20px' }}>
      <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '14px' }}>Quick EMI Check</div>
      <input
        type="text"
        placeholder="Property price (â‚¹)"
        value={price}
        onChange={e => setPrice(e.target.value)}
        style={{ width: '100%', borderBottom: '1px solid var(--border)', border: 'none', background: 'transparent', outline: 'none', fontFamily: 'var(--font-sans)', fontSize: '0.92rem', color: 'var(--text-primary)', padding: '8px 0', marginBottom: '12px' }}
      />
      {emi > 0 && (
        <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          EMI at 8.5% for 20Y: <strong style={{ color: 'var(--text-accent)', fontFamily: 'var(--font-serif)' }}>â‚¹{emi.toLocaleString('en-IN')}/mo</strong>
        </div>
      )}
    </div>
  );
}

// Recently viewed sidebar section
function RecentlyViewed() {
  const [viewed, setViewed] = useState<any[]>([]);
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('elena_viewed') || '[]');
      setViewed(stored.slice(0, 3));
    } catch {}
  }, []);
  if (!viewed.length) return null;

  return (
    <div style={{ border: '1px solid var(--border)', padding: '20px', marginTop: '20px' }}>
      <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)', marginBottom: '14px' }}>Recently Viewed</div>
      {viewed.map(p => (
        <Link key={p.id} href={`/property/${p.id}`} style={{ textDecoration: 'none', display: 'flex', gap: '10px', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
          {p.image && <img src={p.image} alt={p.title} style={{ width: 56, height: 42, objectFit: 'cover', flexShrink: 0 }} />}
          <div>
            <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem', color: 'var(--text-primary)', lineHeight: 1.3 }}>{p.title}</div>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '0.82rem', color: 'var(--text-accent)' }}>â‚¹{((p.price || 0) / 10000000).toFixed(1)} Cr</div>
          </div>
        </Link>
      ))}
    </div>
  );
}

// Top areas sidebar
const TOP_AREAS = [
  { rank: '01', name: 'Sector 150 Noida', pct: '+18.4%' },
  { rank: '02', name: 'Dwarka Expressway', pct: '+15.2%' },
  { rank: '03', name: 'Golf Course Ext Rd', pct: '+14.8%' },
  { rank: '04', name: 'Sohna Road GGN', pct: '+13.1%' },
  { rank: '05', name: 'Greater Noida West', pct: '+12.6%' },
];

export default function PropertiesPage() {
  const { properties, total, loading, error, filters, updateFilter } = useProperties();

  return (
    <main style={{ backgroundColor: 'var(--bg-primary)', minHeight: '100vh', paddingTop: '72px' }}>
      {/* Notification Manager */}
      <NotificationManager />

      {/* â”€â”€ HERO STRIP â”€â”€ */}
      <div style={{ backgroundColor: 'var(--bg-primary)', padding: '40px 0' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 2rem', display: 'flex', gap: '48px', alignItems: 'center' }}>
          {/* Left */}
          <div style={{ flex: '0 0 58%' }}>
            <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--text-muted)', marginBottom: '16px' }}>Â§ 01 / PROPERTIES</div>
            <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(2.2rem, 3.5vw, 3.2rem)', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.05, marginBottom: '16px' }}>
              Properties,{' '}
              <em style={{ color: 'var(--text-accent)' }}>curated.</em>
            </h1>
            <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.92rem', color: 'var(--text-muted)', lineHeight: 1.55, marginBottom: '20px', maxWidth: '480px' }}>
              Verified listings across 28 Indian cities. Updated daily. Powered by Elena AI.
            </p>
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center', fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              <span>12,000+ listings</span>
              <span style={{ opacity: 0.4 }}>Â·</span>
              <span>28 cities</span>
              <span style={{ opacity: 0.4 }}>Â·</span>
              <span>Updated today</span>
            </div>
          </div>


        </div>
      </div>

      {/* â”€â”€ LIVE MARKET TICKER â”€â”€ */}
      <div className="market-ticker-strip">
        <div className="marquee-wrapper">
          <div className="marquee-track" style={{ display: 'flex', gap: '0' }}>
            {[
              'Delhi NCR â†‘14.8%', 'Mumbai â†‘11.2%', 'Bangalore â†‘16.8%', 'Pune â†‘9.4%',
              'Noida Sector 150: â‚¹5,800/sqft', 'Gurgaon Golf Rd: â‚¹11,400/sqft',
              'New Launch: Lodha Bellavista Thane', 'Hot Deal: 3BHK Whitefield â‚¹72L',
              'Hyderabad Hitech City â†‘13.2%', 'Chennai OMR: â‚¹6,200/sqft',
              'Delhi NCR â†‘14.8%', 'Mumbai â†‘11.2%', 'Bangalore â†‘16.8%', 'Pune â†‘9.4%',
            ].map((item, i) => (
              <span key={i} style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'white', textTransform: 'uppercase', letterSpacing: '0.08em', padding: '0 32px', whiteSpace: 'nowrap' }}>
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* â”€â”€ FILTER BAR â”€â”€ */}
      <FilterBar
        filters={filters as any}
        onFilter={updateFilter as any}
        total={total}
      />

      {/* â”€â”€ MAIN CONTENT AREA â”€â”€ */}
      <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '40px 2rem', display: 'flex', gap: '40px', alignItems: 'flex-start' }}>

        {/* LEFT â€” Property listing (68%) */}
        <div style={{ flex: '0 0 68%', minWidth: 0 }}>
          {/* Results header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '28px' }}>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.3rem', color: 'var(--text-primary)' }}>
              Showing {(total || properties.length).toLocaleString('en-IN')} properties
            </h2>
            <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>Sorted by: Most Relevant</span>
          </div>

          {error && (
            <div style={{ marginBottom: '16px' }}>
              <p style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '0.875rem' }}>
                {error} â€” showing cached results.
              </p>
            </div>
          )}

          {loading ? (
            <Loader message="Finding properties..." />
          ) : (
            <PropertyGrid properties={properties} />
          )}
        </div>

        {/* RIGHT SIDEBAR â€” Market Intelligence (32%) */}
        <div style={{ flex: '0 0 32%', position: 'sticky', top: '140px' }}>

          {/* Market Pulse */}
          <div style={{ border: '1px solid var(--border)', padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '20px' }}>
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.1rem', color: 'var(--text-primary)' }}>Market Pulse</div>
              <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', color: 'var(--text-muted)' }}>Delhi NCR Â· Updated today</div>
            </div>

            {[
              { label: 'Avg Price PSF', value: 'â‚¹8,240', change: 'â†‘ 14.8% YoY' },
              { label: 'New Listings (30d)', value: '1,284', change: 'â†‘ 12% vs last month' },
              { label: 'Avg Days on Market', value: '34 days', change: 'â†“ 6 days faster' },
            ].map((stat, i) => (
              <div key={i} style={{ padding: '14px 0', borderBottom: i < 2 ? '1px solid var(--border)' : 'none' }}>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>{stat.label}</div>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', color: 'var(--text-accent)', lineHeight: 1 }}>{stat.value}</div>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '3px' }}>{stat.change}</div>
              </div>
            ))}
          </div>

          {/* Top Areas This Week */}
          <div style={{ border: '1px solid var(--border)', padding: '20px', marginTop: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '16px' }}>
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1rem', color: 'var(--text-primary)' }}>Top Areas</div>
              <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', color: 'var(--text-muted)' }}>By appreciation</div>
            </div>
            {TOP_AREAS.map((area, i) => (
              <div key={area.rank} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: i < TOP_AREAS.length - 1 ? '1px solid var(--border)' : 'none' }}>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'var(--font-serif)', fontSize: '0.92rem', color: 'var(--text-accent)', minWidth: '24px' }}>{area.rank}</span>
                  <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem', color: 'var(--text-primary)' }}>{area.name}</span>
                </div>
                <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.75rem', color: 'var(--text-accent)', fontWeight: 600 }}>{area.pct}</span>
              </div>
            ))}
          </div>

          {/* Elena Quick Search */}
          <div style={{ border: '1px solid var(--text-accent)', padding: '20px', marginTop: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <Mic2 size={20} color="var(--text-accent)" />
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1rem', color: 'var(--text-primary)' }}>Ask Elena</div>
            </div>
            <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: '16px' }}>
              Tell me what you need in any language â€” Hindi, English or Hinglish.
            </div>
            <Link href="/agent" style={{ textDecoration: 'none' }}>
              <button style={{ width: '100%', padding: '12px', backgroundColor: 'var(--text-accent)', color: 'white', border: 'none', fontFamily: 'var(--font-sans)', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.1em', cursor: 'pointer' }}>
                Talk to Elena â†’
              </button>
            </Link>
          </div>

          {/* EMI Calculator */}
          <EMICalc />

          {/* Recently Viewed */}
          <RecentlyViewed />

          {/* Market Trends Snapshot */}
          <div style={{ border: '1px solid var(--border)', padding: '20px', marginTop: '20px' }}>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '14px' }}>Cheap Flats in Delhi NCR</div>
            {[
              { area: 'Greater Noida West', price: 'â‚¹3,800/sqft', type: '2BHK from â‚¹38L' },
              { area: 'Noida Ext (Gaur City)', price: 'â‚¹4,200/sqft', type: '3BHK from â‚¹55L' },
              { area: 'Indirapuram', price: 'â‚¹5,100/sqft', type: '2BHK from â‚¹48L' },
              { area: 'Siddharth Vihar', price: 'â‚¹4,600/sqft', type: '3BHK from â‚¹62L' },
            ].map(item => (
              <div key={item.area} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem', color: 'var(--text-primary)' }}>{item.area}</span>
                  <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--text-accent)' }}>{item.price}</span>
                </div>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '2px' }}>{item.type}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
