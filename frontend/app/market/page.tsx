'use client';

import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from 'recharts';
import Link from 'next/link';
import { Download, TrendingUp, Building2, Calendar, Clock } from 'lucide-react';
import { api } from '../lib/api';
import { Loader } from '../components/ui/Loader';
import { ErrorState } from '../components/ui/ErrorState';

const CITIES = ['Delhi NCR', 'Mumbai', 'Bangalore', 'Pune', 'Hyderabad'];

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', padding: '0.75rem 1rem', fontFamily: 'var(--font-sans)' }}>
      <div style={{ fontSize: '0.65rem', letterSpacing: '0.1em', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>{label}</div>
      <div style={{ fontSize: '1rem', fontFamily: 'var(--font-serif)', color: 'var(--text-primary)' }}>
        {payload[0].value.toLocaleString('en-IN')} /sqft
      </div>
    </div>
  );
}

export default function MarketPage() {
  const [activeCity, setActiveCity] = useState(CITIES[0]);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [overview, setOverview] = useState<any>(null);
  const [trends, setTrends] = useState<any>(null);
  const [topAreas, setTopAreas] = useState<any>(null);
  const [newLaunches, setNewLaunches] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string|null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    Promise.all([
      api.market.overview(activeCity).catch(() => null),
      api.market.trends(activeCity).catch(() => null),
      api.market.topAreas(activeCity).catch(() => null),
      api.market.newLaunches(activeCity).catch(() => null)
    ]).then(([ov, tr, ta, nl]) => {
      if (active) {
        setOverview(ov);
        setTrends(tr);
        setTopAreas(ta);
        setNewLaunches(nl);
        setLoading(false);
      }
    }).catch(err => {
      if(active) { setError(err.message); setLoading(false); }
    });
    return () => { active = false; };
  }, [activeCity]);

  if (loading) return <Loader fullPage message={`Loading market data for ${activeCity}...`} />;
  if (error || !overview) return <ErrorState message={error || "Failed to load market data"} onRetry={() => setActiveCity(activeCity)} />;

  const statCards = [
    { label: 'AVG PRICE / SQ.FT.', value: overview.avgPSF, change: overview.psfChange, icon: <TrendingUp size={16} /> },
    { label: 'ACTIVE LISTINGS', value: overview.listings, change: overview.listingsChange, icon: <Building2 size={16} /> },
    { label: 'NEW LAUNCHES', value: overview.launches, change: overview.launchesChange, icon: <Calendar size={16} /> },
    { label: 'DAYS ON MARKET', value: overview.dom, change: overview.domChange, icon: <Clock size={16} /> },
  ];

  return (
    <div style={{ backgroundColor: 'var(--bg-primary)', minHeight: '100vh', paddingTop: '72px' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '4rem 2rem' }}>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '4rem', flexWrap: 'wrap', gap: '2rem' }}>
          <div>
            <span className="section-label" style={{ display: 'block', marginBottom: '1rem' }}>Â§ 05 / MARKET INTELLIGENCE</span>
            <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(2.5rem, 5vw, 4rem)', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em', margin: 0 }}>
              Market <em style={{ color: 'var(--text-accent)' }}>Trends.</em>
            </h1>
          </div>
          <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
            {CITIES.map((city) => (
              <button key={city} onClick={() => setActiveCity(city)} style={{
                fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 600, letterSpacing: '0.1em',
                textTransform: 'uppercase', padding: '8px 0', background: 'transparent', border: 'none',
                borderBottom: `2px solid ${activeCity === city ? 'var(--text-accent)' : 'transparent'}`,
                color: activeCity === city ? 'var(--text-primary)' : 'var(--text-muted)',
                cursor: 'pointer', transition: 'all 0.2s ease',
              }}>
                {city}
              </button>
            ))}
          </div>
        </div>

        <motion.div
          key={activeCity + '-stats'}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: '5rem', borderTop: '1px solid var(--border)' }}
        >
          {statCards.map((stat, i) => (
            <div key={i} style={{ padding: '2rem', borderRight: i < 3 ? '1px solid var(--border)' : 'none', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.62rem', letterSpacing: '0.12em', color: 'var(--text-muted)', textTransform: 'uppercase' }}>{stat.label}</div>
                <div style={{ color: 'var(--text-muted)', opacity: 0.5 }}>{stat.icon}</div>
              </div>
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                {i === 0 ? 'â‚¹' : ''}{stat.value}
              </div>
              <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.82rem', color: stat.change.startsWith('+') ? 'var(--text-accent)' : 'var(--text-muted)' }}>
                {stat.change}
              </div>
            </div>
          ))}
        </motion.div>

        {trends && (
        <div style={{ marginBottom: '6rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', color: 'var(--text-primary)', margin: 0 }}>
              24-Month Price Trend
            </h2>
            <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--text-muted)', letterSpacing: '0.06em' }}>{activeCity} Â· Price per sq.ft.</span>
          </div>
          <motion.div key={activeCity + '-chart'} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            style={{ height: '380px', width: '100%', border: '1px solid var(--border)', padding: '2rem' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends}>
                <defs>
                  <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#B5481A" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#B5481A" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" axisLine={false} tickLine={false}
                  tick={{ fontFamily: 'var(--font-sans)', fontSize: 11, fill: '#6B6560' }} dy={10}
                  interval={3}
                />
                <YAxis axisLine={false} tickLine={false}
                  tick={{ fontFamily: 'var(--font-sans)', fontSize: 11, fill: '#6B6560' }}
                  domain={['dataMin - 500', 'dataMax + 500']} dx={-8}
                  tickFormatter={(v) => v.toLocaleString('en-IN')}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="price" stroke="#B5481A" strokeWidth={2}
                  fillOpacity={1} fill="url(#areaGrad)"
                  activeDot={{ r: 5, fill: '#F2EDE6', stroke: '#B5481A', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </motion.div>
        </div>
        )}

        {topAreas && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4rem', marginBottom: '6rem' }} className="market-grid">
          <div>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', color: 'var(--text-primary)', marginBottom: '2rem' }}>Top Micro-Markets</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
              {topAreas.areas.map((m: any, i: number) => (
                <motion.div key={i} initial={{ opacity: 0, x: -16 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}
                  style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 0', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', fontWeight: 600, color: 'var(--text-muted)', width: '20px', flexShrink: 0 }}>
                    {String(i + 1).padStart(2, '0')}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '6px' }}>{m.name}</div>
                    <div style={{ height: '4px', backgroundColor: 'var(--border)', borderRadius: '2px', position: 'relative', overflow: 'hidden' }}>
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${(m.appreciation / 22) * 100}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, delay: i * 0.1 }}
                        style={{ position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: i === 0 ? 'var(--text-accent)' : '#8B7355', borderRadius: '2px' }}
                      />
                    </div>
                  </div>
                  <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.1rem', color: i === 0 ? 'var(--text-accent)' : 'var(--text-primary)', fontWeight: 600, flexShrink: 0 }}>
                    +{m.appreciation}%
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <div>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', color: 'var(--text-primary)', marginBottom: '2rem' }}>Demand Heatmap</h2>
            <div style={{ border: '1px solid var(--border)', padding: '1.5rem', marginBottom: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: '4px', height: '260px' }}>
                {topAreas.heatData.map((intensity: number, i: number) => {
                  let bg = 'rgba(217, 210, 200, 0.3)';
                  if (intensity > 0.85) bg = '#B5481A';
                  else if (intensity > 0.7) bg = 'rgba(181,72,26,0.65)';
                  else if (intensity > 0.5) bg = 'rgba(181,72,26,0.35)';
                  else if (intensity > 0.3) bg = 'rgba(181,72,26,0.15)';
                  return (
                    <motion.div key={i} whileHover={{ scale: 1.15 }}
                      initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
                      transition={{ delay: i * 0.01 }}
                      title={`Intensity: ${Math.round(intensity * 100)}%`}
                      style={{ backgroundColor: bg, borderRadius: '1px', cursor: 'default', transition: 'background-color 0.3s ease' }}
                    />
                  );
                })}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              <span>Low demand</span>
              <div style={{ flex: 1, height: '4px', background: 'linear-gradient(to right, rgba(181,72,26,0.1), var(--text-accent))', borderRadius: '2px' }} />
              <span>High demand</span>
            </div>
          </div>
        </div>
        )}

        {newLaunches && (
        <div style={{ marginBottom: '6rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', color: 'var(--text-primary)', margin: 0 }}>New Launches</h2>
            <Link href="/properties" style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-accent)', textDecoration: 'none', borderBottom: '1px solid var(--text-accent)', paddingBottom: '2px' }}>
              View All â†’
            </Link>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '2rem' }}>
            {newLaunches.map((launch: any, i: number) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                style={{ border: '1px solid var(--border)', padding: '2rem', backgroundColor: 'var(--white)', transition: 'border-color 0.2s ease' }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--text-accent)')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}
              >
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-accent)', marginBottom: '1rem' }}>
                  {launch.status}
                </div>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>{launch.name}</div>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>{launch.location}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                  <div>
                    <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.62rem', letterSpacing: '0.1em', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Starting</div>
                    <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.1rem', color: 'var(--text-primary)' }}>&#x20B9;{launch.price}</div>
                  </div>
                  <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', border: '1px solid var(--border)', padding: '4px 10px', color: 'var(--text-muted)' }}>{launch.type}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
        )}

        {/* â”€â”€ Market Report Footer â”€â”€ */}
        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          style={{ backgroundColor: 'var(--bg-dark)', padding: '4rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '2rem', flexWrap: 'wrap' }}>
          <div>
            <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', display: 'block', marginBottom: '1rem' }}>
              ELENA MARKET INTELLIGENCE
            </span>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2.5rem', color: 'var(--white)', marginBottom: '1rem', margin: '0 0 1rem' }}>
              Q3 2024 Market Report
            </h2>
            <p style={{ fontFamily: 'var(--font-sans)', color: 'rgba(255,255,255,0.55)', maxWidth: '500px', lineHeight: 1.7, margin: 0 }}>
              Deep dive into institutional investments, luxury segment growth, NRI buying patterns, and infra projects impacting real estate values across all tier-1 cities.
            </p>
          </div>
          <button
            onClick={async () => {
              try {
                setIsGeneratingPDF(true);
                // Dynamically import html2pdf.js only on the client side
                const html2pdfModule = await import('html2pdf.js');
                const html2pdf = html2pdfModule.default || html2pdfModule;
                
                const container = document.createElement('div');
                container.innerHTML = `
                  <div style="font-family: 'Inter', system-ui, sans-serif; padding: 60px; color: #1a1a18; background-color: #f2ede6; min-height: 1040px; width: 800px;">
                    <div style="text-align: center; margin-bottom: 50px;">
                      <h1 style="font-family: 'Playfair Display', Georgia, serif; font-size: 28px; font-weight: 400; text-transform: uppercase; letter-spacing: 6px; margin-bottom: 12px; color: #b5481a;">Elena Market Intelligence</h1>
                      <h2 style="font-family: 'Playfair Display', Georgia, serif; font-size: 18px; font-weight: 400; font-style: italic; margin-top: 0; color: #6b6560; letter-spacing: 1px;">Q3 2024 Market Report</h2>
                      <div style="height: 1px; background: linear-gradient(to right, transparent, rgba(181,72,26,0.2), transparent); margin-top: 40px;"></div>
                    </div>
                    
                    <div style="margin-bottom: 45px;">
                      <h3 style="font-family: 'Playfair Display', Georgia, serif; font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: 2px; color: #b5481a; margin-bottom: 15px;">Executive Summary</h3>
                      <p style="font-size: 13.5px; font-weight: 300; line-height: 2; color: #3b3530; margin: 0;">
                        The third quarter of 2024 marks a pivotal shift in India's top metropolitan real estate markets. A combination of robust institutional capital inflows, stabilized interest rates, and evolving regulatory frameworks has catalyzed exceptional growth in both premium residential and Grade-A commercial sectors.
                      </p>
                    </div>

                    <div style="margin-bottom: 45px;">
                      <h3 style="font-family: 'Playfair Display', Georgia, serif; font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: 2px; color: #b5481a; margin-bottom: 15px;">Key Highlights</h3>
                      <ul style="font-size: 13.5px; font-weight: 300; line-height: 2; color: #3b3530; list-style-type: none; padding-left: 0; margin: 0;">
                        <li style="margin-bottom: 12px; position: relative; padding-left: 16px;"><span style="position: absolute; left: 0; color: #b5481a; font-size: 10px;">âœ¦</span> <strong style="font-weight: 500; color: #1a1a18;">Luxury Segment Resilience:</strong> Properties priced above â‚¹5 Cr saw a 22% YoY increase in absorption.</li>
                        <li style="margin-bottom: 12px; position: relative; padding-left: 16px;"><span style="position: absolute; left: 0; color: #b5481a; font-size: 10px;">âœ¦</span> <strong style="font-weight: 500; color: #1a1a18;">NRI Influx:</strong> Depreciating rupee value relative to USD/GBP has driven a 15% uptick in NRI investments, particularly in Bengaluru and NCR.</li>
                        <li style="position: relative; padding-left: 16px;"><span style="position: absolute; left: 0; color: #b5481a; font-size: 10px;">âœ¦</span> <strong style="font-weight: 500; color: #1a1a18;">Commercial Yields:</strong> Grade-A office spaces continue to offer attractive yields averaging 7.5% to 8.2%, outperforming traditional fixed-income instruments.</li>
                      </ul>
                    </div>
                    
                    <div style="margin-bottom: 45px;">
                      <h3 style="font-family: 'Playfair Display', Georgia, serif; font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: 2px; color: #b5481a; margin-bottom: 15px;">Regional Breakdown</h3>
                      <p style="font-size: 13.5px; font-weight: 300; line-height: 2; color: #3b3530; margin: 0;">
                        <strong style="font-weight: 500; color: #1a1a18;">NCR:</strong> Infrastructure developments like the Jewar Airport are pushing micro-markets like Noida Sector 150 into premium brackets. <br/><br/>
                        <strong style="font-weight: 500; color: #1a1a18;">Mumbai:</strong> Coastal Road completion has rejuvenated South Mumbai demand while shifting focus to micro-markets like Worli and Lower Parel.<br/><br/>
                        <strong style="font-weight: 500; color: #1a1a18;">Bengaluru:</strong> North Bengaluru remains the undisputed leader for capital appreciation, driven by IT sector expansions and airport connectivity.
                      </p>
                    </div>

                    <div style="margin-top: 100px; text-align: center;">
                      <div style="height: 1px; background: linear-gradient(to right, transparent, rgba(107,101,96,0.2), transparent); margin-bottom: 20px;"></div>
                      <p style="font-size: 10px; font-weight: 400; letter-spacing: 2px; color: #6b6560; text-transform: uppercase;">
                        Confidential & Proprietary <span style="margin: 0 10px;">|</span> Â© 2026 Elena Market Intelligence
                      </p>
                    </div>
                  </div>
                `;
                
                const opt: any = {
                  margin:       0,
                  filename:     'Elena_Q3_2024_Market_Report.pdf',
                  image:        { type: 'jpeg', quality: 0.98 },
                  html2canvas:  { scale: 2 },
                  jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
                };
                
                await html2pdf().set(opt).from(container).save();
              } catch (e) {
                console.error("Failed to generate PDF", e);
              } finally {
                setIsGeneratingPDF(false);
              }
            }}
            disabled={isGeneratingPDF}
            style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', backgroundColor: 'var(--text-accent)', color: 'var(--white)', border: 'none', padding: '1rem 2.5rem', fontFamily: 'var(--font-sans)', fontSize: '0.78rem', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', cursor: isGeneratingPDF ? 'wait' : 'pointer', transition: 'background-color 0.2s', flexShrink: 0, opacity: isGeneratingPDF ? 0.7 : 1 }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#9a3a13')}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'var(--text-accent)')}
          >
            {isGeneratingPDF ? "Generating..." : <><Download size={16} /> Download PDF</>}
          </button>
        </motion.div>

        {/* â”€â”€ Knowledge Base CTA â”€â”€ */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          style={{ borderTop: '1px solid var(--border)', padding: '4rem 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '2rem' }}
        >
          <div>
            <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', display: 'block', marginBottom: '0.75rem' }}>KNOWLEDGE BASE</span>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', color: 'var(--text-primary)', margin: '0 0 0.75rem' }}>
              Learn before you invest.
            </h2>
            <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.88rem', color: 'var(--text-muted)', margin: 0, maxWidth: 440, lineHeight: 1.65 }}>
              18 expert guides on buying, RERA, home loans, NRI rules, and city-by-city breakdowns.
            </p>
          </div>
          <Link
            href="/knowledge"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontFamily: 'var(--font-sans)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', border: '1px solid var(--border)', color: 'var(--text-primary)', padding: '1rem 2.5rem', textDecoration: 'none' }}
          >
            Browse Knowledge Base â†’
          </Link>
        </motion.div>

      </div>
    </div>
  );
}
