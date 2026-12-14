'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { BookOpen, Info, Layers, PhoneCall, SlidersHorizontal } from 'lucide-react';
import { CATALOGUE, formatInr } from '../lib/voice/catalogue';
import type { Property } from '../lib/types';

/* ----------------------------------------------------------------------------
 * The agent's knowledge base: the fixed set of listings Elena may quote on a
 * call, shown the way she sees them. Every number here is the same number she
 * reads from get_property_details.
 * -------------------------------------------------------------------------- */

const ALL = 'All';
const STATUS_LABEL: Record<string, string> = { 'Ready to Move': 'Ready', 'Under Construction': 'Under Construction', 'New Launch': 'New Launch' };

function Chips({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <p className="vc-label" style={{ marginBottom: 10 }}>{label}</p>
      <div style={{ display: 'inline-flex', flexWrap: 'wrap', border: '1px solid var(--border)', background: 'var(--bg-primary)' }}>
        {[ALL, ...options].map((o) => (
          <button
            key={o}
            onClick={() => onChange(o)}
            aria-pressed={value === o}
            style={{
              padding: '9px 16px',
              border: 'none',
              cursor: 'pointer',
              fontFamily: 'var(--font-sans)',
              fontSize: '0.82rem',
              fontWeight: value === o ? 600 : 400,
              background: value === o ? 'var(--white)' : 'transparent',
              color: value === o ? 'var(--text-accent)' : 'var(--text-primary)',
              boxShadow: value === o ? 'inset 0 -2px 0 var(--text-accent)' : 'none',
            }}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Log scale: prices span ~15×, so a linear axis would crush the affordable end. */
function useScale(list: Property[]) {
  const min = Math.min(...list.map((p) => p.price)) * 0.8;
  const max = Math.max(...list.map((p) => p.price)) * 1.15;
  return (v: number) => ((Math.log(v) - Math.log(min)) / (Math.log(max) - Math.log(min))) * 100;
}

const LADDER_SAMPLE = 10;
const GRID_PAGE = 8;

/** Up to n items evenly spaced through a sorted list — cheapest and dearest always included. */
function spread<T>(list: T[], n: number): T[] {
  if (list.length <= n) return list;
  return Array.from({ length: n }, (_, i) => list[Math.round((i * (list.length - 1)) / (n - 1))]);
}

export default function PropertiesPage() {
  const [city, setCity] = useState(ALL);
  const [type, setType] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [ladderAll, setLadderAll] = useState(false);
  const [gridCount, setGridCount] = useState(GRID_PAGE);

  const cities = useMemo(() => Array.from(new Set(CATALOGUE.map((p) => p.city))), []);
  const types = useMemo(() => Array.from(new Set(CATALOGUE.map((p) => p.type))), []);
  const statuses = useMemo(() => Array.from(new Set(CATALOGUE.map((p) => STATUS_LABEL[p.status] ?? p.status))), []);

  const shown = CATALOGUE.filter(
    (p) =>
      (city === ALL || p.city === city) &&
      (type === ALL || p.type === type) &&
      (status === ALL || (STATUS_LABEL[p.status] ?? p.status) === status),
  );
  const ladderFull = [...shown].sort((a, b) => a.price - b.price);
  // A short, evenly spread sample keeps the ladder readable; the whole list is one click away.
  const ladder = ladderAll ? ladderFull : spread(ladderFull, LADDER_SAMPLE);
  const grid = shown.slice(0, gridCount);
  const scale = useScale(CATALOGUE);
  const ticks = [5e6, 1e7, 2.5e7, 5e7, 1e8].filter((t) => scale(t) > 0 && scale(t) < 100);
  const ready = CATALOGUE.filter((p) => p.status === 'Ready to Move').length;
  const minP = Math.min(...CATALOGUE.map((p) => p.price));
  const maxP = Math.max(...CATALOGUE.map((p) => p.price));

  return (
    <div style={{ background: 'var(--bg-primary)', minHeight: '100vh', padding: '96px clamp(12px, 2.5vw, 32px) 48px' }}>
      <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* ---------------- Header + stats ---------------- */}
        <section className="vc-card" style={{ padding: 'clamp(24px, 4vw, 52px)' }}>
          <span className="vc-chip">
            <BookOpen size={12} /> The agent&rsquo;s knowledge base
          </span>
          <div style={{ marginTop: 22, display: 'grid', gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1fr)', gap: 32 }} className="vc-hero-grid">
            <h1 style={{ fontSize: 'clamp(2.2rem, 4.5vw, 3.8rem)', lineHeight: 1.04 }}>
              Everything Elena knows, and <em style={{ color: 'var(--text-accent)' }}>nothing she doesn&rsquo;t.</em>
            </h1>
            <p style={{ fontSize: '0.95rem', lineHeight: 1.75, color: 'var(--text-muted)' }}>
              This is not a listings page. It is the fixed set of facts the agent is permitted to state on a call. A compact
              index goes into her system instruction; the full sheet is what{' '}
              <code className="vc-mono" style={{ background: 'var(--bg-primary)', padding: '1px 6px', color: 'var(--text-accent)' }}>get_property_details</code>{' '}
              returns when a caller asks something specific. Anything outside it — another city, a plot, today&rsquo;s land
              rate — she looks up live with{' '}
              <code className="vc-mono" style={{ background: 'var(--bg-primary)', padding: '1px 6px', color: 'var(--text-accent)' }}>get_market_prices</code>{' '}
              instead of guessing.
            </p>
          </div>

          <div style={{ marginTop: 36, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
            {[
              { k: 'Listings', v: String(CATALOGUE.length), accent: true },
              { k: 'Price range', v: `${formatInr(minP)} – ${formatInr(maxP)}` },
              { k: 'Cities', v: String(cities.length), sub: cities.join(' · ') },
              { k: 'Ready to move', v: String(ready) },
            ].map((s) => (
              <div key={s.k} style={{ padding: '22px 24px', minHeight: 150, background: s.accent ? 'var(--text-accent)' : 'var(--bg-primary)', color: s.accent ? 'var(--white)' : 'var(--text-primary)', border: s.accent ? 'none' : '1px solid var(--border)' }}>
                <p className="vc-label" style={{ color: s.accent ? 'rgba(255,255,255,0.75)' : undefined }}>{s.k}</p>
                <p style={{ marginTop: 12, fontFamily: 'var(--font-serif)', fontSize: '1.9rem', fontWeight: 700 }}>{s.v}</p>
                {s.sub ? <p style={{ marginTop: 6, fontSize: '0.74rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>{s.sub}</p> : null}
              </div>
            ))}
          </div>

          <div style={{ marginTop: 22, display: 'flex', gap: 12, padding: '14px 18px', background: '#FBF3E4', borderLeft: '3px solid var(--text-accent)', maxWidth: 900 }}>
            <Info size={16} color="var(--text-accent)" style={{ flexShrink: 0, marginTop: 3 }} />
            <p style={{ fontSize: '0.84rem', lineHeight: 1.6 }}>
              <strong style={{ color: 'var(--text-accent)' }}>Demo inventory.</strong> These listings are illustrative; RERA
              numbers are placeholders, and the photographs are representative stock. Live market rates Elena quotes come
              from the web at call time and are labelled as estimates.
            </p>
          </div>
        </section>

        {/* ---------------- Filter ---------------- */}
        <section className="vc-card" style={{ padding: '24px clamp(20px, 3vw, 40px)' }} id="inventory">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '1.2rem' }}>
              <SlidersHorizontal size={18} color="var(--text-accent)" /> Filter
            </h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              <strong style={{ color: 'var(--text-primary)' }}>{shown.length}</strong> of {CATALOGUE.length} listings
            </span>
          </div>
          <div style={{ marginTop: 20, display: 'flex', flexWrap: 'wrap', gap: 24 }}>
            <Chips label="City" options={cities} value={city} onChange={(v) => { setCity(v); setGridCount(GRID_PAGE); }} />
            <Chips label="Type" options={types} value={type} onChange={(v) => { setType(v); setGridCount(GRID_PAGE); }} />
            <Chips label="Status" options={statuses} value={status} onChange={(v) => { setStatus(v); setGridCount(GRID_PAGE); }} />
          </div>
        </section>

        {/* ---------------- Price ladder ---------------- */}
        <section className="vc-card" style={{ padding: 'clamp(24px, 3vw, 44px)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 20 }}>
            <div>
              <span className="vc-chip">
                <Layers size={12} /> Price ladder
              </span>
              <h2 style={{ marginTop: 16, fontSize: 'clamp(1.7rem, 3.2vw, 2.6rem)' }}>
                Why ₹1 Cr and ₹2.5 Cr land on <em style={{ color: 'var(--text-accent)' }}>different homes</em>
              </h2>
            </div>
            <p style={{ maxWidth: 340, fontSize: '0.84rem', lineHeight: 1.6, color: 'var(--text-muted)' }}>
              Each bar is one listing&rsquo;s price against a shared scale. Log scale — the range spans{' '}
              {Math.round(maxP / minP)}×.
            </p>
          </div>

          <div className="vc-wash" style={{ marginTop: 26, padding: 'clamp(12px, 2vw, 22px)', border: '1px solid var(--border)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 16, padding: '0 14px 10px' }} className="vc-ladder-row">
              <span />
              <div style={{ position: 'relative', height: 16 }}>
                {ticks.map((t) => (
                  <span key={t} style={{ position: 'absolute', left: `${scale(t)}%`, transform: 'translateX(-50%)', fontSize: '0.72rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    {formatInr(t)}
                  </span>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {ladder.map((p) => {
                // Bar spans ±8% around the listed price, the usual negotiating band.
                const lo = scale(p.price * 0.92);
                const hi = scale(p.price * 1.08);
                const isNew = p.status === 'New Launch';
                return (
                  <Link key={p.id} href={`/property/${p.id}`} className="vc-ladder-row" style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 16, alignItems: 'center', padding: '12px 14px', background: 'var(--white)', border: '1px solid var(--border)', textDecoration: 'none', color: 'inherit' }}>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontWeight: 600, fontSize: '0.92rem', color: isNew ? 'var(--text-accent)' : 'var(--text-primary)' }}>{p.title}</p>
                      <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {p.location} · {p.status}
                      </p>
                    </div>
                    <div style={{ position: 'relative', height: 22 }}>
                      {ticks.map((t) => (
                        <span key={t} style={{ position: 'absolute', left: `${scale(t)}%`, top: 4, bottom: 4, width: 1, background: 'var(--border)' }} />
                      ))}
                      <span style={{ position: 'absolute', left: 0, right: 0, top: 10, height: 2, background: 'var(--bg-primary)' }} />
                      <span style={{ position: 'absolute', left: `${lo}%`, width: `${hi - lo}%`, top: 7, height: 8, background: isNew ? 'rgba(181,72,26,0.45)' : 'var(--text-accent)' }} />
                      <span style={{ position: 'absolute', left: `calc(${hi}% + 10px)`, top: 1, fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                        {p.priceLabel} · {p.bhk}BHK
                      </span>
                    </div>
                  </Link>
                );
              })}
              {ladder.length === 0 ? <p style={{ padding: 20, color: 'var(--text-muted)', fontStyle: 'italic' }}>Nothing matches those filters.</p> : null}
            </div>
            {ladderFull.length > LADDER_SAMPLE ? (
              <div style={{ marginTop: 14, textAlign: 'center' }}>
                <button type="button" className="btn btn-outlined-dark" onClick={() => setLadderAll((v) => !v)}>
                  {ladderAll ? 'Show a sample' : `Show all ${ladderFull.length} on the ladder`}
                </button>
              </div>
            ) : null}
          </div>
        </section>

        {/* ---------------- Every listing ---------------- */}
        <section className="vc-card" style={{ padding: 'clamp(20px, 3vw, 40px)' }}>
          <span className="vc-chip">Listings</span>
          <div style={{ marginTop: 22, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
            {grid.map((p) => (
              <Link key={p.id} href={`/property/${p.id}`} className="vc-card vc-rise" style={{ display: 'flex', flexDirection: 'column', padding: 10, textDecoration: 'none', color: 'inherit' }}>
                <div style={{ position: 'relative' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image} alt={p.title} style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', display: 'block' }} />
                  <span style={{ position: 'absolute', top: 12, left: 12, background: 'var(--white)', padding: '4px 10px', fontSize: '0.72rem', fontWeight: 600 }}>{p.status}</span>
                </div>
                <div style={{ padding: '14px 6px 6px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{p.location}</p>
                  <h3 style={{ marginTop: 4, fontSize: '1.25rem' }}>{p.title}</h3>
                  <p style={{ marginTop: 6, fontSize: '0.84rem', lineHeight: 1.55, color: 'var(--text-muted)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {p.description}
                  </p>
                  <p style={{ marginTop: 12, fontFamily: 'var(--font-serif)', fontWeight: 700, fontSize: '1.1rem' }}>{p.priceLabel}</p>
                  <div style={{ marginTop: 'auto', paddingTop: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="vc-pill" style={{ color: 'var(--text-accent)', borderColor: 'var(--text-accent)' }}>{p.bhk}BHK</span>
                    <span className="vc-pill">{p.area.toLocaleString('en-IN')} sq ft</span>
                    <span style={{ marginLeft: 'auto', fontSize: '0.74rem', color: 'var(--text-muted)' }}>{p.builder}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          {shown.length > grid.length ? (
            <div style={{ marginTop: 22, textAlign: 'center' }}>
              <button type="button" className="btn btn-outlined-dark" onClick={() => setGridCount((n) => n + GRID_PAGE)}>
                Show more · {shown.length - grid.length} left
              </button>
            </div>
          ) : null}
        </section>

        {/* ---------------- CTA ---------------- */}
        <section className="vc-card" style={{ padding: 16 }}>
          <div style={{ background: 'var(--bg-dark)', color: 'var(--white)', padding: 'clamp(40px, 7vw, 88px) 24px', textAlign: 'center' }}>
            <h2 style={{ fontSize: 'clamp(2rem, 4vw, 3.2rem)', color: 'var(--white)' }}>
              Ask her about any of <em style={{ color: 'var(--text-accent)' }}>these.</em>
            </h2>
            <p style={{ marginTop: 14, color: 'rgba(255,255,255,0.7)' }}>Name a budget and a city and watch her pick. Then change the budget.</p>
            <Link href="/agent" className="btn btn-rust" style={{ marginTop: 28 }}>
              <PhoneCall size={15} /> Start a call
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
