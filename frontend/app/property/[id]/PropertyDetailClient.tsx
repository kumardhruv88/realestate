'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, BadgeCheck, Building2, CalendarCheck, LayoutGrid, Mic, PhoneCall } from 'lucide-react';
import type { Property } from '../../lib/types';
import { getBuilderByName } from '../../lib/builderData';
import { priceTrend } from '../../lib/voice/catalogue';
import PropertyImageGallery from '../../components/properties/PropertyImageGallery';
import EMICalculator from '../../components/properties/EMICalculator';
import PriceHistoryChart from '../../components/properties/PriceHistoryChart';
import NeighbourhoodInfo from '../../components/properties/NeighbourhoodInfo';
import BuilderCard from '../../components/properties/BuilderCard';
import BookingModal from '../../components/properties/BookingModal';
import VirtualTourViewer from '../../components/properties/VirtualTourViewer';

function growthPct(p: Property): number | undefined {
  const h = p.priceHistory;
  if (!h?.length || h.length < 2 || !h[0].price) return undefined;
  return Math.round(((h[h.length - 1].price - h[0].price) / h[0].price) * 100);
}

/** The first sentence of the room narration — what Elena actually says about it on a call. */
function elenaLine(p: Property): string {
  const n = p.tourRooms?.[0]?.narration_hi;
  if (n) return n.split(/(?<=[.!?।])\s/)[0];
  return p.status === 'Ready to Move' ? `${p.bhk}BHK ready to move hai, ${p.priceLabel} mein.` : `${p.status} — ${p.priceLabel} se start.`;
}

export default function PropertyDetailClient({ property: p, next }: { property: Property; next: { id: string; title: string } }) {
  const [booking, setBooking] = useState(false);
  const [tourImage, setTourImage] = useState<string | null>(null);
  const builder = getBuilderByName(p.builder);
  const growth = growthPct(p);
  const ring = Math.max(4, Math.min(100, growth ?? 0));
  const R = 64;
  const C = 2 * Math.PI * R;

  const units = [
    { label: 'Price', value: p.priceLabel, sub: `₹${p.pricePerSqft.toLocaleString('en-IN')}/sq ft`, accent: true },
    { label: 'Configuration', value: `${p.bhk}BHK`, sub: `${p.area.toLocaleString('en-IN')} sq ft · ${p.type}` },
    { label: 'Floor · Facing', value: p.floor, sub: `${p.facing} facing · ${p.parking} parking` },
  ];

  return (
    <div style={{ background: 'var(--bg-primary)', minHeight: '100vh', padding: '88px clamp(12px, 2.5vw, 32px) 48px' }}>
      <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* ---------------- Hero ---------------- */}
        <section
          style={{
            position: 'relative',
            overflow: 'hidden',
            minHeight: 'min(86vh, 820px)',
            color: 'var(--white)',
            backgroundImage: `linear-gradient(100deg, rgba(26,26,24,0.92) 0%, rgba(26,26,24,0.72) 42%, rgba(26,26,24,0.18) 100%), url(${p.images[1] ?? p.image})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            padding: 'clamp(20px, 3vw, 40px)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <nav style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
            <Link href="/properties" style={navLink}>
              <span style={circleBtn}>
                <ArrowLeft size={16} />
              </span>
              All properties
            </Link>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 22 }}>
              <Link href="/properties#inventory" style={navLink}>
                <Building2 size={15} /> Inventory
              </Link>
              <Link href="/leads" style={navLink}>
                <LayoutGrid size={15} /> Leads
              </Link>
            </div>
            <Link href={`/property/${next.id}`} style={{ ...navLink, marginLeft: 'auto' }}>
              {next.title}
              <span style={circleBtn}>
                <ArrowRight size={16} />
              </span>
            </Link>
          </nav>

          <div style={{ marginTop: 'clamp(32px, 7vh, 80px)', display: 'grid', gridTemplateColumns: 'minmax(0, 1.3fr) minmax(0, 1fr)', gap: 24, alignItems: 'start' }} className="vc-hero-grid">
            <div>
              <p className="vc-label" style={{ color: 'rgba(255,255,255,0.6)' }}>— {p.city}</p>
              <h1 style={{ marginTop: 14, fontSize: 'clamp(2.6rem, 6.5vw, 5.6rem)', lineHeight: 0.98, color: 'var(--white)', maxWidth: '12ch' }}>
                {p.title}
                <em style={{ color: 'var(--text-accent)' }}>.</em>
              </h1>
              <p style={{ marginTop: 22, fontSize: '1.05rem', color: 'rgba(255,255,255,0.88)' }}>
                {p.location} · {p.type} · {p.status}
              </p>
              <p style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.95rem' }}>
                <span className="vc-avatar elena" style={{ width: 24, height: 24, fontSize: '0.75rem' }}>
                  {p.builder[0]}
                </span>
                {p.builder}
              </p>
              <p style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.74rem', color: 'rgba(255,255,255,0.6)' }}>
                <BadgeCheck size={13} /> {p.rera} · demo registration, verify on the state RERA portal
              </p>
            </div>

            {growth != null ? (
              <div style={{ justifySelf: 'end', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <svg width={170} height={170} viewBox="0 0 170 170" aria-label={`Price per sq ft up ${growth}% over 24 months`}>
                  <circle cx={85} cy={85} r={R} fill="rgba(26,26,24,0.75)" stroke="rgba(255,255,255,0.85)" strokeWidth={4} />
                  <circle cx={85} cy={85} r={R} fill="none" stroke="var(--text-accent)" strokeWidth={10} strokeLinecap="round" strokeDasharray={`${(ring / 100) * C} ${C}`} transform="rotate(-90 85 85)" />
                  <text x={85} y={88} textAnchor="middle" style={{ fontFamily: 'var(--font-serif)', fontWeight: 700, fontSize: 38, fill: '#fff' }}>
                    {growth >= 0 ? '+' : ''}
                    {growth}%
                  </text>
                  <text x={85} y={112} textAnchor="middle" style={{ fontFamily: 'var(--font-sans)', fontSize: 11, fill: 'rgba(255,255,255,0.75)', letterSpacing: 1 }}>
                    PRICE / SQ FT
                  </text>
                </svg>
                <span style={{ marginTop: 10, background: 'var(--bg-primary)', color: 'var(--text-primary)', padding: '6px 14px', fontSize: '0.76rem', fontWeight: 600 }}>
                  {priceTrend(p)?.replace('per sq ft ', '')}
                </span>
              </div>
            ) : null}
          </div>

          <div style={{ marginTop: 'auto', paddingTop: 40, display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 14 }}>
            {units.map((u, i) => (
              <div
                key={u.label}
                className="vc-rise"
                style={{
                  animationDelay: `${i * 80}ms`,
                  minWidth: 200,
                  padding: '18px 22px',
                  background: u.accent ? 'var(--text-accent)' : i === 1 ? 'var(--white)' : 'var(--bg-primary)',
                  color: u.accent ? 'var(--white)' : 'var(--text-primary)',
                  transform: i === 1 ? 'translateY(-36px)' : undefined,
                }}
              >
                {i === 1 ? (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 14 }}>
                    {p.images.slice(0, 2).map((src) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={src} src={src} alt="" style={{ width: '100%', height: 92, objectFit: 'cover' }} />
                    ))}
                  </div>
                ) : null}
                <p style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem', fontWeight: 700 }}>{u.value}</p>
                <p className="vc-label" style={{ marginTop: 8, color: u.accent ? 'rgba(255,255,255,0.75)' : undefined }}>{u.label}</p>
                <p style={{ marginTop: 2, fontSize: '0.8rem', opacity: 0.85 }}>{u.sub}</p>
              </div>
            ))}

            <div style={{ marginLeft: 'auto', background: 'var(--white)', color: 'var(--text-primary)', padding: '18px 22px', maxWidth: 340 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="vc-avatar elena vc-live-ring" style={{ width: 34, height: 34, fontSize: '1rem' }}>E</span>
                <div>
                  <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>Elena</p>
                  <p style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    <PhoneCall size={11} /> on the call
                  </p>
                </div>
              </div>
              <p style={{ marginTop: 12, fontFamily: 'var(--font-serif)', fontSize: '1.1rem', lineHeight: 1.35 }}>&ldquo;{elenaLine(p)}&rdquo;</p>
            </div>
          </div>
        </section>

        {/* ---------------- Actions ---------------- */}
        <section className="vc-card" style={{ padding: '18px 24px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
          <p style={{ fontFamily: 'var(--font-serif)', fontSize: '1.15rem', marginRight: 'auto' }}>
            Questions about {p.title}? Elena knows every detail on this sheet.
          </p>
          <Link href={`/agent?about=${p.id}`} className="btn btn-rust">
            <Mic size={15} /> Ask Elena about this flat
          </Link>
          <button onClick={() => setBooking(true)} className="btn btn-outlined-dark">
            <CalendarCheck size={15} /> Book a site visit
          </button>
        </section>

        {/* ---------------- Details ---------------- */}
        <div className="vc-grid-call">
          <section className="vc-card" style={{ padding: 'clamp(20px, 3vw, 36px)' }}>
            <PropertyImageGallery images={p.images} title={p.title} onOpenTour={p.tourRooms?.length ? () => setTourImage(p.tourRooms![0].image) : undefined} />
            <p className="vc-label" style={{ marginTop: 28 }}>About this home</p>
            <p style={{ marginTop: 10, lineHeight: 1.75, color: 'var(--text-muted)', maxWidth: '70ch' }}>{p.description}</p>

            <p className="vc-label" style={{ marginTop: 28 }}>Amenities</p>
            <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {p.amenities.map((a) => (
                <span key={a} className="vc-pill" style={{ color: 'var(--text-primary)' }}>
                  {a}
                </span>
              ))}
            </div>

            {p.tourRooms?.length ? (
              <>
                <p className="vc-label" style={{ marginTop: 32 }}>Room by room</p>
                <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
                  {p.tourRooms.map((r) => (
                    <button key={r.room} onClick={() => setTourImage(r.image)} className="vc-card" style={{ textAlign: 'left', cursor: 'pointer', padding: 0, overflow: 'hidden' }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={r.image} alt={r.room} style={{ width: '100%', height: 130, objectFit: 'cover', display: 'block' }} />
                      <div style={{ padding: '10px 12px' }}>
                        <p style={{ fontFamily: 'var(--font-serif)', fontWeight: 700 }}>{r.room}</p>
                        <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{r.area_sqft} sq ft · open 360° view</p>
                      </div>
                    </button>
                  ))}
                </div>
              </>
            ) : null}

            <p className="vc-label" style={{ marginTop: 32 }}>Price history (₹ per sq ft)</p>
            <div style={{ marginTop: 10 }}>
              <PriceHistoryChart data={p.priceHistory} />
            </div>
          </section>

          <aside style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="vc-card" style={{ padding: 22 }}>
              <EMICalculator price={p.price} />
            </div>
            <div className="vc-card" style={{ padding: 22 }}>
              <p className="vc-label" style={{ marginBottom: 10 }}>Neighbourhood</p>
              <NeighbourhoodInfo places={p.nearbyPlaces} />
            </div>
            {p.broker ? (
              <div className="vc-card" style={{ padding: 22 }}>
                <p className="vc-label">Listing broker</p>
                <p style={{ marginTop: 8, fontFamily: 'var(--font-serif)', fontSize: '1.1rem', fontWeight: 700 }}>{p.broker.name}</p>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Calls you to confirm every visit Elena books.</p>
              </div>
            ) : null}
            {builder ? <BuilderCard builder={builder} /> : null}
          </aside>
        </div>
      </div>

      <BookingModal isOpen={booking} onClose={() => setBooking(false)} propertyTitle={p.title} propertyId={p.id} broker={p.broker} />
      {tourImage ? <VirtualTourViewer imageUrl={tourImage} onClose={() => setTourImage(null)} /> : null}
    </div>
  );
}

const navLink: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 10,
  color: 'var(--white)',
  textDecoration: 'none',
  fontSize: '0.92rem',
  fontWeight: 600,
};

const circleBtn: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 42,
  height: 42,
  borderRadius: '50%',
  background: 'rgba(255,255,255,0.14)',
  border: '1px solid rgba(255,255,255,0.25)',
};
