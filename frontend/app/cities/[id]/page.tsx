'use client';
import { useParams } from 'next/navigation';
import { mockCities } from '../../lib/mockData';
import { CITY_INTEL } from '../page';
import { motion } from 'framer-motion';
import Link from 'next/link';

export default function CityDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const city = mockCities.find(c => c.id === id);

  if (!city) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', color: 'var(--text-primary)' }}>City not found</div>
      </div>
    );
  }

  const intel = CITY_INTEL[city.name];

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-primary)', paddingBottom: '100px' }}>
      {/* ── HERO SECTION ── */}
      <div style={{ position: 'relative', height: '40vh', minHeight: '350px', maxHeight: '500px', overflow: 'hidden' }}>
        <motion.img 
          initial={{ scale: 1.05 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.5, ease: 'easeOut' }}
          src={city.image} 
          alt={city.name} 
          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 40%' }} 
        />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, var(--bg-primary) 0%, transparent 80%)' }} />
        
        <div style={{ position: 'absolute', bottom: 0, left: 0, width: '100%', padding: '40px 80px' }}>
          <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }}>
            <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '4rem', fontWeight: 400, color: 'var(--text-primary)', marginBottom: '8px', textShadow: '0 4px 20px rgba(0,0,0,0.1)' }}>
              {city.name}
            </h1>
            {intel && (
              <div style={{ fontFamily: 'var(--font-sans)', fontSize: '1.2rem', fontWeight: 300, color: 'var(--text-muted)', letterSpacing: '0.05em' }}>
                {intel.tagline}
              </div>
            )}
          </motion.div>
        </div>
      </div>

      {/* ── CONTENT ── */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 80px' }}>
        {intel ? (
          <>
            <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }} 
              style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '60px' }}>
              {[
                { label: 'Average Price / Sq.Ft.', value: `₹${intel.avgPSF.toLocaleString('en-IN')}` },
                { label: '1 Year Growth', value: intel.growth1Y, accent: true },
                { label: 'Rental Yield', value: intel.rentalYield },
                { label: 'Active Listings', value: city.propertyCount.toLocaleString('en-IN') }
              ].map((stat, i) => (
                <div key={i} style={{ 
                  background: 'rgba(255, 255, 255, 0.4)', backdropFilter: 'blur(10px)', 
                  border: '1px solid rgba(255, 255, 255, 0.3)', borderRadius: '12px', padding: '24px',
                  boxShadow: '0 4px 30px rgba(0, 0, 0, 0.05)'
                }}>
                  <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.75rem', fontWeight: 400, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)', marginBottom: '8px' }}>
                    {stat.label}
                  </div>
                  <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', fontWeight: 400, color: stat.accent ? 'var(--text-accent)' : 'var(--text-primary)' }}>
                    {stat.value}
                  </div>
                </div>
              ))}
            </motion.div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '60px' }}>
              <div>
                <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', fontWeight: 400, color: 'var(--text-primary)', marginBottom: '24px' }}>Market Overview</h2>
                <p style={{ fontFamily: 'var(--font-sans)', fontSize: '1.05rem', fontWeight: 300, lineHeight: 1.8, color: 'var(--text-muted)', marginBottom: '40px' }}>
                  {intel.description}
                </p>

                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', fontWeight: 400, color: 'var(--text-primary)', marginBottom: '20px' }}>Hot Localities</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  {intel.hotLocalities.map((loc, i) => (
                    <motion.div key={i} whileHover={{ y: -2 }} style={{ 
                      background: 'var(--white)', border: '1px solid var(--border)', borderRadius: '8px', padding: '20px',
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                    }}>
                      <div>
                        <div style={{ fontFamily: 'var(--font-sans)', fontSize: '1rem', fontWeight: 400, color: 'var(--text-primary)' }}>{loc.name}</div>
                        <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.85rem', fontWeight: 300, color: 'var(--text-muted)' }}>{loc.psf} / sq.ft.</div>
                      </div>
                      <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-accent)' }}>
                        {loc.change}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ 
                  background: 'var(--white)', border: '1px solid var(--border)', borderRadius: '16px', padding: '32px',
                  position: 'sticky', top: '100px'
                }}>
                  <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', color: 'var(--text-primary)', marginBottom: '24px' }}>Explore Properties</h3>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '32px' }}>
                    {intel.budgetRecs.map((rec, i) => (
                      <div key={i} style={{ borderLeft: '3px solid var(--text-accent)', paddingLeft: '16px' }}>
                        <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-accent)', marginBottom: '4px' }}>
                          {rec.label}
                        </div>
                        <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: '4px' }}>
                          From {rec.from}
                        </div>
                        <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                          {rec.areas}
                        </div>
                      </div>
                    ))}
                  </div>

                  <Link href={`/properties?city=${city.name}`} style={{ textDecoration: 'none' }}>
                    <button style={{ 
                      width: '100%', background: 'var(--text-primary)', color: 'var(--white)', 
                      fontFamily: 'var(--font-sans)', fontSize: '0.9rem', fontWeight: 500, letterSpacing: '0.1em', textTransform: 'uppercase',
                      padding: '16px', border: 'none', borderRadius: '8px', cursor: 'pointer', transition: 'background 0.2s ease'
                    }} onMouseOver={e => e.currentTarget.style.background = 'var(--text-accent)'} onMouseOut={e => e.currentTarget.style.background = 'var(--text-primary)'}>
                      View {city.name} Listings
                    </button>
                  </Link>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div style={{ fontFamily: 'var(--font-sans)', fontSize: '1rem', color: 'var(--text-muted)' }}>Detailed intelligence for this city is being updated.</div>
        )}
      </div>
    </div>
  );
}
