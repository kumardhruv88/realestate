'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowRight, CalendarDays, Mic, PhoneCall, PhoneIncoming, RefreshCw, Search, X } from 'lucide-react';
import { useLeads } from '../lib/hooks/useLeads';
import { formatInr } from '../lib/voice/catalogue';
import { leadFields } from '../lib/voice/lead-fields';
import { WEEKDAYS, visitSlot, visitWeekday, type Weekday } from '../lib/voice/visit-day';
import { maskPhone, redactContacts } from '../lib/voice/safety';
import type { LeadRequirements } from '../lib/voice/types';

/* ----------------------------------------------------------------------------
 * The CRM. Every row here was written by Elena during a call (or by the
 * booking form); nothing is seeded. Polls the backend every 30 s.
 * -------------------------------------------------------------------------- */

interface Lead {
  id: string;
  session_id?: string;
  user_name?: string;
  user_phone?: string;
  city?: string;
  locality?: string;
  budget?: number;
  intent_score?: number;
  band?: 'hot' | 'warm' | 'cold';
  status?: string;
  call_status?: string;
  channel?: string;
  property_name?: string;
  fields_captured?: number;
  duration_sec?: number;
  site_visit_requested?: boolean;
  site_visit_preference?: string;
  appointment_date?: string;
  appointment_time?: string;
  requirements?: LeadRequirements;
  transcript?: { role: string; text: string; at: number }[];
  summary?: { headline?: string; summary?: string; nextAction?: string; objections?: string[]; groundedness?: { score: number; contradicted: number } };
  safety?: { abuseStrikes?: number; events?: { kind: string }[] };
  created_at?: string;
  updated_at?: string;
}

type BandFilter = 'all' | 'hot' | 'warm' | 'cold' | 'unscored';

const BAND_COLOR: Record<string, string> = { hot: 'var(--text-accent)', warm: '#B7791F', cold: 'var(--text-muted)' };

function bandOf(l: Lead): 'hot' | 'warm' | 'cold' | undefined {
  if (l.band) return l.band;
  if (l.channel !== 'voice' && l.intent_score != null) return l.intent_score >= 65 ? 'hot' : l.intent_score >= 35 ? 'warm' : 'cold';
  return undefined;
}
const isLive = (l: Lead) => l.call_status === 'in_progress' && Date.now() - new Date(l.updated_at ?? 0).getTime() < 60_000;
const initials = (n?: string) => (n && n !== 'Unidentified caller' ? n.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase() : '?');
const clock = (s?: number) => (s == null ? '—' : `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`);
const place = (l: Lead) => [l.locality, l.city].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(', ') || (l.channel === 'voice' ? 'browser call' : '—');

export default function LeadsPage() {
  const { leads: raw, loading, refresh } = useLeads();
  const leads = raw as Lead[];
  const [band, setBand] = useState<BandFilter>('all');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<Lead | null>(null);

  const sorted = useMemo(
    () => [...leads].sort((a, b) => new Date(b.updated_at ?? b.created_at ?? 0).getTime() - new Date(a.updated_at ?? a.created_at ?? 0).getTime()),
    [leads],
  );
  const counts = {
    all: leads.length,
    hot: leads.filter((l) => bandOf(l) === 'hot').length,
    warm: leads.filter((l) => bandOf(l) === 'warm').length,
    cold: leads.filter((l) => bandOf(l) === 'cold').length,
    unscored: leads.filter((l) => !bandOf(l)).length,
  };
  const filtered = sorted.filter((l) => {
    const b = bandOf(l);
    if (band !== 'all' && (band === 'unscored' ? b : b !== band)) return false;
    if (!query) return true;
    return `${l.user_name} ${l.user_phone} ${l.city} ${l.locality} ${l.property_name}`.toLowerCase().includes(query.toLowerCase());
  });

  const voice = leads.filter((l) => l.channel === 'voice');
  const today = voice.filter((l) => new Date(l.created_at ?? 0).toDateString() === new Date().toDateString()).length;
  const scored = counts.hot + counts.warm + counts.cold;
  const pct = (n: number) => (scored ? Math.round((n / scored) * 100) : 0);
  const durations = voice.map((l) => l.duration_sec).filter((d): d is number => typeof d === 'number' && d > 0);
  const avgLen = durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : undefined;
  const live = sorted.find(isLive);

  const demand = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of leads) for (const c of l.requirements?.configurations ?? []) m.set(c.toUpperCase(), (m.get(c.toUpperCase()) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [leads]);
  const geography = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of leads) {
      const c = l.requirements?.preferredCities?.[0] ?? l.city;
      if (c && c !== 'Unknown' && c !== 'TBD') m.set(c, (m.get(c) ?? 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7);
  }, [leads]);

  return (
    <div style={{ background: 'var(--bg-primary)', minHeight: '100vh', padding: '96px clamp(12px, 2.5vw, 32px) 48px' }}>
      <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="vc-grid-dash">
          {/* ---------------- Lead list ---------------- */}
          <section className="vc-card" style={{ padding: 'clamp(20px, 2.5vw, 32px)', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <h1 style={{ fontSize: 'clamp(2.2rem, 3.6vw, 3rem)' }}>
                  Leads<em style={{ color: 'var(--text-accent)' }}>.</em>
                </h1>
                <p style={{ marginTop: 4, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  {voice.length} calls · {leads.length} leads in the CRM
                </p>
              </div>
              <Link href="/agent" className="btn btn-rust" aria-label="Start a call with Elena" style={{ padding: 16 }}>
                <PhoneCall size={20} />
              </Link>
            </div>

            <div style={{ marginTop: 20, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(['all', 'hot', 'warm', 'cold', 'unscored'] as BandFilter[]).map((b) => (
                <button
                  key={b}
                  onClick={() => setBand(b)}
                  aria-pressed={band === b}
                  style={{
                    padding: '9px 16px',
                    borderRadius: 999,
                    border: 'none',
                    boxShadow: band === b ? 'none' : 'inset 0 0 0 1px var(--line-soft)',
                    background: band === b ? 'var(--bg-dark)' : 'var(--white)',
                    color: band === b ? 'var(--white)' : 'var(--text-primary)',
                    cursor: 'pointer',
                    fontSize: '0.88rem',
                    fontWeight: 500,
                  }}
                >
                  {b === 'unscored' ? 'Not scored' : b[0].toUpperCase() + b.slice(1)}{' '}
                  <span style={{ opacity: 0.6, fontWeight: 400, fontSize: '0.72rem' }}>{counts[b]}</span>
                </button>
              ))}
            </div>

            <label style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8, borderRadius: 999, padding: '0 16px', background: 'var(--bg-primary)' }}>
              <Search size={14} color="var(--text-muted)" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, phone, city, property" style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', padding: '10px 0', fontSize: '0.84rem', fontFamily: 'var(--font-sans)' }} />
            </label>

            <div className="vc-scroll" style={{ marginTop: 14, maxHeight: 620, display: 'flex', flexDirection: 'column', gap: 10, paddingRight: 4 }}>
              {loading && !leads.length ? <p style={{ padding: 20, color: 'var(--text-muted)', fontStyle: 'italic' }}>Loading the CRM…</p> : null}
              {!loading && !filtered.length ? (
                <p style={{ padding: 20, color: 'var(--text-muted)', fontStyle: 'italic', lineHeight: 1.6 }}>
                  {leads.length ? 'No leads match.' : 'No leads yet. Start a call with Elena and the record appears here as she talks.'}
                </p>
              ) : null}
              {filtered.map((l) => {
                const b = bandOf(l);
                const filled = l.fields_captured ?? (l.requirements ? leadFields(l.requirements).filter((f) => f.value).length : 0);
                return (
                  <article key={l.id} className="vc-rise" style={{ borderRadius: 22, padding: '18px 20px', background: 'var(--white)', boxShadow: 'var(--shadow-soft)' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '44px minmax(0,1fr) auto auto', gap: 12, alignItems: 'center' }}>
                      <span className="vc-avatar caller" style={{ width: 44, height: 44, fontSize: '0.86rem', color: 'var(--text-accent)' }}>{initials(l.user_name)}</span>
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontWeight: 600, fontSize: '0.98rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{l.user_name || 'Unidentified caller'}</p>
                        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{place(l)}</p>
                      </div>
                      <div style={{ textAlign: 'center', minWidth: 58 }}>
                        <p style={{ fontFamily: 'var(--font-serif)', fontWeight: 700, fontSize: '1.1rem' }}>{isLive(l) ? '—' : b ? l.intent_score : '—'}</p>
                        <p style={{ fontSize: '0.7rem', color: isLive(l) ? 'var(--text-accent)' : b ? BAND_COLOR[b] : 'var(--text-muted)', textTransform: 'capitalize' }}>
                          {isLive(l) ? 'Live' : b ?? 'Not scored'}
                        </p>
                      </div>
                      <div style={{ textAlign: 'right', minWidth: 76 }}>
                        <p style={{ fontFamily: 'var(--font-serif)', fontWeight: 700, fontSize: '1.02rem' }}>{l.budget ? formatInr(l.budget) : '—'}</p>
                        <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Budget</p>
                      </div>
                    </div>
                    <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ flex: 1 }}>
                        <div className="vc-meter">
                          <div style={{ width: `${(filled / 14) * 100}%` }} />
                        </div>
                        <p style={{ marginTop: 6, fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          <strong style={{ color: 'var(--text-primary)' }}>{filled}/14</strong> fields captured
                          {l.property_name ? ` · ${l.property_name}` : ''}
                          {l.safety?.events?.length ? (
                            <span style={{ marginLeft: 6, color: 'var(--text-accent)', fontWeight: 600 }}>· {l.safety.events.length} guardrail</span>
                          ) : null}
                          {l.summary?.groundedness?.contradicted ? (
                            <span style={{ marginLeft: 6, color: 'var(--text-accent)', fontWeight: 600 }}>· {l.summary.groundedness.contradicted} fact error</span>
                          ) : null}
                        </p>
                      </div>
                      <button onClick={() => setOpen(l)} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, border: 'none', background: 'none', color: 'var(--text-accent)', fontWeight: 600, fontSize: '0.84rem', cursor: 'pointer' }}>
                        View <ArrowRight size={14} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h3 style={{ fontSize: '1.15rem', color: 'var(--text-muted)' }}>Recent calls</h3>
                <button onClick={() => refresh()} aria-label="Refresh" style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                  <RefreshCw size={15} />
                </button>
              </div>
              <ul style={{ listStyle: 'none', marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {voice.slice(0, 5).map((l) => (
                  <li key={l.id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span className="vc-avatar caller" style={{ width: 36, height: 36, fontSize: '0.76rem', position: 'relative' }}>
                      {initials(l.user_name)}
                      <span style={{ position: 'absolute', right: -1, bottom: -1, width: 10, height: 10, borderRadius: '50%', border: '2px solid var(--white)', background: isLive(l) ? '#3C9A5F' : 'var(--border)' }} />
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: '0.88rem', fontWeight: 600 }}>{l.user_name || 'Unidentified caller'}</p>
                      <p style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        <Mic size={11} /> Browser call · {isLive(l) ? 'live now' : clock(l.duration_sec)}
                      </p>
                    </div>
                  </li>
                ))}
                {!voice.length ? <li style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No calls yet.</li> : null}
              </ul>
              {live ? (
                <Link href="/agent" style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', background: 'var(--bg-primary)', borderRadius: 18, boxShadow: 'inset 0 0 0 1px rgba(181,72,26,0.35)', textDecoration: 'none', color: 'inherit' }}>
                  <span className="vc-thinking" style={{ display: 'flex', gap: 3 }}>
                    <span />
                    <span />
                    <span />
                  </span>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>Elena is on a call</p>
                    <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{live.user_name || 'Unidentified caller'} · {live.fields_captured ?? 0}/14 fields so far</p>
                  </div>
                  <span className="vc-avatar elena vc-live-ring" style={{ width: 36, height: 36 }}>E</span>
                </Link>
              ) : null}
            </div>
          </section>

          {/* ---------------- Analytics ---------------- */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
              <StatTile accent icon={<PhoneIncoming size={22} />} big={today} bigLabel="Calls today" small={voice.length} smallLabel="calls in all" />
              <StatTile icon={<Mic size={22} />} big={scored} bigLabel="Leads scored" small={counts.hot} smallLabel="hot leads" />
            </div>

            <section className="vc-card" style={{ padding: 'clamp(20px, 2.5vw, 32px)' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 32 }}>
                <div>
                  <h2 style={{ fontSize: '1.6rem' }}>Lead quality</h2>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{scored} of {leads.length} leads scored after hang-up</p>
                  <div style={{ marginTop: 20, display: 'flex', alignItems: 'center', gap: 24 }}>
                    <ul style={{ listStyle: 'none', flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {(['hot', 'warm', 'cold'] as const).map((k) => (
                        <li key={k} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.9rem' }}>
                          <span style={{ width: 12, height: 12, background: BAND_COLOR[k] }} />
                          <span style={{ flex: 1, textTransform: 'capitalize' }}>{k} leads</span>
                          <strong>{pct(counts[k])}%</strong>
                        </li>
                      ))}
                    </ul>
                    <Donut parts={[counts.hot, counts.warm, counts.cold]} label={`${pct(counts.hot)}%`} />
                  </div>

                  <h3 style={{ marginTop: 32, fontSize: '1.15rem' }}>In demand</h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Configurations buyers asked for</p>
                  <Bars rows={demand} empty="Fills in as callers name a BHK." />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.6rem' }}>Lead geography</h2>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Where callers want to buy</p>
                  <Bars rows={geography} empty="Fills in as callers name a city." />
                  <div style={{ marginTop: 28, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                    {[
                      { k: 'Voice', v: String(voice.length) },
                      { k: 'Web booking', v: String(leads.length - voice.length) },
                      { k: 'Avg. length', v: clock(avgLen) },
                    ].map((s) => (
                      <div key={s.k} className="vc-wash" style={{ border: '1px solid var(--border)', padding: '14px 16px' }}>
                        <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{s.k}</p>
                        <p className="vc-mono" style={{ marginTop: 4, fontSize: '1.5rem', fontWeight: 600 }}>{s.v}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>

        <VisitBoard leads={leads} />
      </div>

      {open ? <LeadDrawer lead={open} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}

/* ---------------------------------------------------------------- pieces */

function StatTile({ accent, icon, big, bigLabel, small, smallLabel }: { accent?: boolean; icon: React.ReactNode; big: number; bigLabel: string; small: number; smallLabel: string }) {
  const fg = accent ? 'var(--white)' : 'var(--text-primary)';
  return (
    <div style={{ background: accent ? 'var(--text-accent)' : 'var(--bg-dark)', color: 'var(--white)', padding: 28, minHeight: 280, display: 'flex', flexDirection: 'column' }}>
      <span style={{ width: 64, height: 64, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--white)', color: accent ? 'var(--text-accent)' : 'var(--bg-dark)' }}>{icon}</span>
      <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'flex-end', gap: 12 }}>
        <span style={{ fontFamily: 'var(--font-serif)', fontSize: '4.4rem', lineHeight: 0.9, fontWeight: 700, color: fg === 'var(--white)' ? fg : 'var(--white)' }}>{big}</span>
        <span style={{ fontSize: '0.95rem', lineHeight: 1.2, opacity: 0.85 }}>{bigLabel.split(' ').map((w) => <span key={w} style={{ display: 'block' }}>{w}</span>)}</span>
      </div>
      <div style={{ marginTop: 22, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.25)', display: 'flex', alignItems: 'baseline', gap: 10 }}>
        <span style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', fontWeight: 700 }}>{small}</span>
        <span style={{ fontSize: '0.86rem', opacity: 0.85 }}>{smallLabel}</span>
      </div>
    </div>
  );
}

function Donut({ parts, label }: { parts: number[]; label: string }) {
  const total = parts.reduce((a, b) => a + b, 0) || 1;
  const colors = [BAND_COLOR.hot, BAND_COLOR.warm, 'var(--border)'];
  const R = 70;
  const C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <svg width={180} height={180} viewBox="0 0 180 180" aria-label={`${label} hot`}>
      <circle cx={90} cy={90} r={R} fill="none" stroke="var(--bg-primary)" strokeWidth={24} />
      {parts.map((v, i) => {
        const len = (v / total) * C;
        const el = <circle key={i} cx={90} cy={90} r={R} fill="none" stroke={colors[i]} strokeWidth={24} strokeDasharray={`${len} ${C}`} strokeDashoffset={-offset} transform="rotate(-90 90 90)" />;
        offset += len;
        return el;
      })}
      <circle cx={90} cy={90} r={52} fill="var(--white)" stroke="var(--border)" />
      <text x={90} y={94} textAnchor="middle" style={{ fontFamily: 'var(--font-serif)', fontWeight: 700, fontSize: 30, fill: 'var(--text-primary)' }}>{label}</text>
      <text x={90} y={114} textAnchor="middle" style={{ fontFamily: 'var(--font-sans)', fontSize: 10, letterSpacing: 2, fill: 'var(--text-muted)' }}>HOT</text>
    </svg>
  );
}

function Bars({ rows, empty }: { rows: [string, number][]; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  if (!rows.length) return <p style={{ marginTop: 14, fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>{empty}</p>;
  return (
    <ul style={{ listStyle: 'none', marginTop: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
      {rows.map(([k, v]) => (
        <li key={k} style={{ display: 'grid', gridTemplateColumns: '110px 1fr 32px', alignItems: 'center', gap: 12, fontSize: '0.88rem' }}>
          <span style={{ fontWeight: 600 }}>{k}</span>
          <span style={{ height: 6, background: 'var(--bg-primary)', position: 'relative' }}>
            <span style={{ position: 'absolute', inset: 0, width: `${(v / max) * 100}%`, background: 'var(--text-accent)' }} />
          </span>
          <span className="vc-mono" style={{ textAlign: 'right', color: 'var(--text-muted)' }}>{v}</span>
        </li>
      ))}
    </ul>
  );
}

/** Site-visit requests placed on the weekday the buyer asked for — requests, not bookings. */
function VisitBoard({ leads }: { leads: Lead[] }) {
  const visits = leads
    .filter((l) => l.site_visit_requested || l.appointment_date)
    .map((l) => {
      const words = l.site_visit_preference ?? [l.appointment_date, l.appointment_time].filter((x) => x && x !== 'TBD').join(' ');
      return { l, day: visitWeekday(words, l.created_at), slot: visitSlot(l.site_visit_preference ?? l.appointment_time) };
    });
  const columns: (Weekday | 'confirm')[] = [...WEEKDAYS, 'confirm'];
  const MAX = 4;

  return (
    <section className="vc-card" style={{ padding: 'clamp(20px, 2.5vw, 36px)' }}>
      <h2 style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '1.5rem' }}>
        <CalendarDays size={20} color="var(--text-accent)" /> Site visits
      </h2>
      <p style={{ marginTop: 6, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
        {visits.length} requested on calls · placed by the day and time the buyer asked for — requests, not bookings
      </p>
      <div className="vc-scroll" style={{ marginTop: 22, overflowX: 'auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, minmax(150px, 1fr))', gap: 10, minWidth: 1220 }}>
          {columns.map((c) => {
            const items = visits.filter((v) => (c === 'confirm' ? !v.day : v.day === c));
            const confirm = c === 'confirm';
            return (
              <div key={c}>
                <p style={{ textAlign: 'center', fontSize: '0.86rem', fontWeight: confirm ? 600 : 400, color: confirm ? 'var(--text-accent)' : 'var(--text-muted)', marginBottom: 10 }}>
                  {confirm ? 'To confirm' : c}
                </p>
                <div style={{ minHeight: 180, padding: 8, display: 'flex', flexDirection: 'column', gap: 8, background: confirm ? '#FBF3E4' : 'var(--bg-primary)' }}>
                  {items.slice(0, MAX).map(({ l, slot }) => (
                    <div
                      key={l.id}
                      style={{
                        padding: '10px 12px',
                        fontSize: '0.8rem',
                        lineHeight: 1.35,
                        background: confirm ? 'var(--white)' : l.status === 'PENDING_CONFIRMATION' ? 'var(--text-accent)' : 'var(--bg-dark)',
                        color: confirm ? 'var(--text-primary)' : 'var(--white)',
                        border: confirm ? '1px solid var(--border)' : 'none',
                      }}
                    >
                      <p style={{ fontWeight: 700 }}>{(l.user_name || 'Caller').split(' ')[0]}</p>
                      <p style={{ opacity: 0.9 }}>{l.property_name || 'Property TBC'}</p>
                      <p style={{ opacity: 0.8 }}>{confirm ? l.site_visit_preference || 'No time given' : slot}</p>
                    </div>
                  ))}
                  {items.length > MAX ? <p style={{ textAlign: 'center', fontSize: '0.76rem', color: 'var(--text-muted)' }}>+{items.length - MAX} more</p> : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function LeadDrawer({ lead: l, onClose }: { lead: Lead; onClose: () => void }) {
  const fields = l.requirements ? leadFields(l.requirements) : [];
  return (
    <div role="dialog" aria-modal="true" onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(26,26,24,0.45)', display: 'flex', justifyContent: 'flex-end' }}>
      <aside onClick={(e) => e.stopPropagation()} className="vc-scroll vc-rise" style={{ width: 'min(560px, 100%)', height: '100%', background: 'var(--white)', padding: 28 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <div>
            <p className="vc-label">{l.channel === 'voice' ? 'Voice call' : 'Web booking'} · {l.id}</p>
            <h2 style={{ marginTop: 6, fontSize: '1.8rem' }}>{l.user_name || 'Unidentified caller'}</h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{[maskPhone(l.user_phone), place(l)].filter(Boolean).join(' · ')}</p>
          </div>
          <button onClick={onClose} aria-label="Close" style={{ border: 'none', background: 'none', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        {l.summary?.summary ? (
          <div style={{ marginTop: 20 }}>
            <p style={{ fontFamily: 'var(--font-serif)', fontSize: '1.15rem', fontWeight: 700 }}>{l.summary.headline}</p>
            <p style={{ marginTop: 8, fontSize: '0.86rem', lineHeight: 1.7, color: 'var(--text-muted)' }}>{l.summary.summary}</p>
            {l.summary.nextAction ? (
              <div style={{ marginTop: 12, background: 'var(--bg-dark)', color: 'var(--white)', padding: '12px 16px', fontSize: '0.86rem' }}>
                <span className="vc-label" style={{ color: 'rgba(255,255,255,0.6)' }}>Next action</span>
                <p style={{ marginTop: 4 }}>{l.summary.nextAction}</p>
              </div>
            ) : null}
          </div>
        ) : null}

        {fields.length ? (
          <dl className="vc-wash" style={{ marginTop: 20, padding: 6, border: '1px solid var(--border)' }}>
            {fields.map((f) => (
              <div key={f.key} style={{ display: 'grid', gridTemplateColumns: '120px 1fr', padding: '6px 10px', background: f.value ? 'var(--white)' : 'transparent' }}>
                <dt style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{f.label}</dt>
                <dd style={{ textAlign: 'right', fontSize: '0.82rem', fontWeight: f.value ? 600 : 400, color: f.value ? 'var(--text-primary)' : 'var(--border)' }}>{(f.key === 'phone' ? maskPhone(f.value) : f.value) ?? '—'}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p style={{ marginTop: 20, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
            {l.property_name} · {l.appointment_date ?? ''} {l.appointment_time ?? ''}
          </p>
        )}

        {l.transcript?.length ? (
          <>
            <p className="vc-label" style={{ marginTop: 24 }}>Transcript</p>
            <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {l.transcript.map((t, i) => (
                <div key={i} style={{ alignSelf: t.role === 'agent' ? 'flex-start' : 'flex-end', maxWidth: '88%' }}>
                  <p className={`vc-bubble ${t.role === 'agent' ? 'agent' : 'caller'}`} style={{ fontSize: '0.84rem' }}>{redactContacts(t.text)}</p>
                </div>
              ))}
            </div>
          </>
        ) : null}
      </aside>
    </div>
  );
}
