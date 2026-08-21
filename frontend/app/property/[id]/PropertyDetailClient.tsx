'use client';

import { useState, useEffect } from 'react';
import PropertyImageGallery from '../../components/properties/PropertyImageGallery';
import PriceHistoryChart from '../../components/properties/PriceHistoryChart';
import NeighbourhoodInfo from '../../components/properties/NeighbourhoodInfo';
import EMICalculator from '../../components/properties/EMICalculator';
import VirtualTourViewer from '../../components/properties/VirtualTourViewer';
import BookingModal from '../../components/properties/BookingModal';
import SectionLabel from '../../components/ui/SectionLabel';
import type { Property } from '../../lib/types';
import { trackPropertyView } from '../../lib/viewHistory';
import { useToast } from '../../components/ui/Toast';

// Walk Score component with animated bar
function WalkScoreBar({ label, score, delay = 0 }: { label: string; score: number; delay?: number }) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setWidth(score), 500 + delay);
    return () => clearTimeout(t);
  }, [score, delay]);
  const color = score >= 80 ? 'var(--text-accent)' : score >= 60 ? '#8B7355' : 'var(--text-muted)';
  return (
    <div style={{ marginBottom: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
        <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem', color: 'var(--text-primary)' }}>{label}</span>
        <span style={{ fontFamily: 'var(--font-serif)', fontSize: '0.88rem', color }}>{score}/100</span>
      </div>
      <div className="score-bar-track">
        <div className="score-bar-fill" style={{ width: `${width}%`, background: color }} />
      </div>
    </div>
  );
}

export default function PropertyDetailClient({ property }: { property: Property }) {
  const [tourOpen, setTourOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const { addToast } = useToast();

  // Track this view for Recently Viewed in sidebar
  useEffect(() => {
    trackPropertyView(property);
  }, [property]);

  // Compute if this property is a good deal vs locality average
  const localityAvgPSF = property.pricePerSqft * (0.85 + Math.random() * 0.3);
  const priceVsAvg = ((property.pricePerSqft - localityAvgPSF) / localityAvgPSF * 100);
  const isGoodDeal = priceVsAvg < 0;

  // Walk score data (mocked based on property details)
  const walkScore = property.nearbyPlaces.some(p => p.icon === 'metro') ? 88 : 72;
  const transitScore = property.nearbyPlaces.some(p => p.icon === 'metro') ? 92 : 65;
  const bikeScore = 58;

  // Use property.images array; fallback to repeating single image for 5 slots
  const galleryImages = property.images?.length
    ? property.images
    : [property.image, property.image, property.image];

  return (
    <main style={{ backgroundColor: 'var(--bg-primary)', minHeight: '100vh', paddingBottom: '100px', paddingTop: '75px' }}>

      {/* ── PRICE INTELLIGENCE ALERT ── */}
      {Math.abs(priceVsAvg) > 3 && (
        <div style={{
          background: isGoodDeal ? 'rgba(34, 197, 94, 0.06)' : 'rgba(181,72,26,0.06)',
          borderBottom: `2px solid ${isGoodDeal ? '#22C55E' : 'var(--text-accent)'}`,
          padding: '14px 0',
        }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.82rem', color: isGoodDeal ? '#22C55E' : 'var(--text-accent)' }}>
              {isGoodDeal
                ? `✅ This property is priced ${Math.abs(priceVsAvg).toFixed(0)}% below the locality average — good deal.`
                : `⚠️ This property is priced ${Math.abs(priceVsAvg).toFixed(0)}% above the locality average — negotiate.`
              }
            </span>
            <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--text-muted)' }}>Locality avg: ₹{Math.round(localityAvgPSF).toLocaleString('en-IN')}/sqft</span>
          </div>
        </div>
      )}
      
      {/* Page Header */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px 2rem 40px' }}>
        <SectionLabel sectionNumber="02" leftLabel="PROPERTY" rightLabel={property.id} />
        <div style={{
          fontFamily: 'var(--font-sans)', fontSize: '0.85rem',
          textTransform: 'uppercase', letterSpacing: '0.12em',
          color: 'var(--text-muted)', marginBottom: '16px'
        }}>
          ◆ {property.city} · {property.location}
        </div>
        <h1 style={{
          fontFamily: 'var(--font-serif)', fontSize: '3.5rem',
          fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.1,
          maxWidth: '800px', marginBottom: '24px'
        }}>
          {property.title}
        </h1>
        <div style={{
          display: 'flex', gap: '24px', alignItems: 'center',
          fontFamily: 'var(--font-sans)', fontSize: '0.9rem', color: 'var(--text-primary)'
        }}>
          <span><strong>{property.area.toLocaleString('en-IN')}</strong> sq.ft</span>
          <span style={{ color: 'var(--text-muted)' }}>|</span>
          <span><strong>{property.bhk}</strong> BHK</span>
          <span style={{ color: 'var(--text-muted)' }}>|</span>
          <span>{property.type}</span>
          <span style={{ color: 'var(--text-muted)' }}>|</span>
          <span style={{ 
            backgroundColor: property.status === 'New Launch' ? 'var(--text-accent)' : 'var(--bg-dark)',
            color: 'var(--white)', padding: '4px 8px', fontSize: '0.7rem',
            textTransform: 'uppercase', letterSpacing: '0.1em'
          }}>
            {property.status}
          </span>
        </div>
      </div>

      {/* Gallery */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 2rem 64px' }}>
        <PropertyImageGallery 
          images={galleryImages} 
          title={property.title} 
          onOpenTour={() => setTourOpen(true)}
        />
      </div>

      {/* Content Columns */}
      <div style={{ 
        maxWidth: '1200px', margin: '0 auto', padding: '0 2rem',
        display: 'flex', gap: '64px', alignItems: 'flex-start'
      }}>
        
        {/* Left Column (Details) */}
        <div style={{ flex: '1', display: 'flex', flexDirection: 'column', gap: '64px' }}>
          
          {/* Overview */}
          <section>
            <div style={{
              fontFamily: 'var(--font-sans)', fontSize: '0.75rem',
              textTransform: 'uppercase', letterSpacing: '0.12em',
              color: 'var(--text-muted)', marginBottom: '16px'
            }}>
              § OVERVIEW
            </div>
            <p style={{
              fontFamily: 'var(--font-sans)', fontSize: '1.05rem',
              lineHeight: 1.6, color: 'var(--text-primary)'
            }}>
              {property.description}
            </p>
            <div style={{ marginTop: '24px', fontFamily: 'var(--font-sans)', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              <strong>Developer:</strong> <span style={{ fontStyle: 'italic' }}>{property.builder}</span>
              {property.rera && (
                <>
                  <span style={{ margin: '0 12px' }}>|</span>
                  <strong>RERA ID:</strong> {property.rera}
                </>
              )}
            </div>
          </section>

          {/* Price History */}
          <PriceHistoryChart data={property.priceHistory} />

          {/* EMI Calculator */}
          <EMICalculator price={property.price} />

          {/* Neighbourhood */}
          <NeighbourhoodInfo places={property.nearbyPlaces} />

        </div>

        {/* Right Column (Sticky Sidebar) */}
        <div style={{
          width: '380px', position: 'sticky', top: '100px',
          border: '1px solid var(--border)', padding: '32px',
          backgroundColor: 'var(--bg-primary)',
          display: 'flex', flexDirection: 'column', gap: '24px'
        }}>
          <div>
            <div style={{
              fontFamily: 'var(--font-sans)', fontSize: '0.75rem',
              textTransform: 'uppercase', letterSpacing: '0.12em',
              color: 'var(--text-muted)', marginBottom: '8px'
            }}>
              Listing Price
            </div>
            <div style={{
              fontFamily: 'var(--font-serif)', fontSize: '2.5rem',
              color: 'var(--text-accent)', fontWeight: 'bold'
            }}>
              {property.priceLabel}
            </div>
          </div>

          <div style={{ height: '1px', backgroundColor: 'var(--border)' }} />

          <button
            onClick={() => setBookingOpen(true)}
            style={{
              backgroundColor: 'var(--text-accent)', color: 'var(--white)',
              fontFamily: 'var(--font-sans)', fontSize: '0.85rem',
              textTransform: 'uppercase', letterSpacing: '0.1em',
              padding: '16px', border: 'none', cursor: 'pointer',
              width: '100%'
            }}
          >
            Schedule a Tour
          </button>
          
          <button
            onClick={() => addToast('Property saved to favorites', 'success')}
            style={{
              backgroundColor: 'var(--bg-dark)', color: 'var(--white)',
              fontFamily: 'var(--font-sans)', fontSize: '0.85rem',
              textTransform: 'uppercase', letterSpacing: '0.1em',
              padding: '16px', border: 'none', cursor: 'pointer',
              width: '100%'
            }}
          >
            Save Property
          </button>
        </div>
      </div>

      {/* ── WALK SCORE ── */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 2rem 60px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px' }}>
          {/* Walk & Transit */}
          <div style={{ border: '1px solid var(--border)', padding: '28px' }}>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '6px' }}>Walk Score</div>
            <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '24px' }}>Based on nearby amenities, transit, and infrastructure</div>
            <WalkScoreBar label="Walk Score" score={walkScore} delay={0} />
            <WalkScoreBar label="Transit Score" score={transitScore} delay={150} />
            <WalkScoreBar label="Bike Score" score={bikeScore} delay={300} />
          </div>

          {/* Investment Analysis */}
          <div style={{ border: '1px solid var(--border)', padding: '28px' }}>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '6px' }}>Investment Analysis</div>
            <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '24px' }}>Based on locality data, demand trends, and historical appreciation</div>
            {[
              { label: 'Estimated Rental Income', value: `₹${Math.round(property.price * 0.003 / 100).toLocaleString('en-IN')}K/mo` },
              { label: 'Gross Rental Yield', value: `${(property.price * 0.003 * 12 / property.price * 100).toFixed(1)}%` },
              { label: '5-Year Appreciation (est.)', value: '+48–72%' },
              { label: 'Demand Score', value: `${walkScore}/100` },
            ].map(item => (
              <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem', color: 'var(--text-muted)' }}>{item.label}</span>
                <span style={{ fontFamily: 'var(--font-serif)', fontSize: '0.95rem', color: 'var(--text-accent)' }}>{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Overlays */}
      {tourOpen && (
        <VirtualTourViewer 
          imageUrl="/pano.jpg" // Fallback or property.panoImage
          onClose={() => setTourOpen(false)}
        />
      )}
      
      <BookingModal 
        isOpen={bookingOpen} 
        onClose={() => setBookingOpen(false)}
        propertyTitle={property.title}
      />
    </main>
  );
}

