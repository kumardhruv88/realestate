import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Mic } from 'lucide-react';
import PropertyGrid from '../../components/properties/PropertyGrid';
import { mockCities, mockProperties } from '../../lib/mockData';

export function generateStaticParams() {
  return mockCities.map((c) => ({ id: c.id }));
}

export default async function CityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const city = mockCities.find((c) => c.id === id);
  if (!city) notFound();

  const listings = mockProperties.filter((p) => p.city.toLowerCase() === city.name.toLowerCase());

  return (
    <div style={{ background: 'var(--bg-primary)', minHeight: '100vh', padding: '110px clamp(16px, 4vw, 56px) 64px' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto' }}>
        <Link href="/cities" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.74rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', textDecoration: 'none' }}>
          <ArrowLeft size={14} /> All cities
        </Link>
        <div style={{ marginTop: 20, display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 24 }}>
          <div>
            <p className="section-label">{city.state}</p>
            <h1 style={{ fontSize: 'clamp(2.4rem, 5vw, 4rem)', marginTop: 8 }}>
              {city.name}
              <em style={{ color: 'var(--text-accent)' }}>.</em>
            </h1>
            <p style={{ marginTop: 10, color: 'var(--text-muted)' }}>
              Avg ₹{city.avgPricePSF.toLocaleString('en-IN')}/sq ft · {listings.length} listing{listings.length === 1 ? '' : 's'} Elena can pitch today
            </p>
          </div>
          <Link href={`/agent?city=${encodeURIComponent(city.name)}`} className="btn btn-rust">
            <Mic size={15} /> Ask Elena about {city.name}
          </Link>
        </div>
        <div style={{ marginTop: 40 }}>
          {listings.length ? (
            <PropertyGrid properties={listings} />
          ) : (
            <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
              No listings here yet — Elena can still pull live market rates for {city.name} on a call.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
