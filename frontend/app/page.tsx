import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarDays,
  Check,
  Ear,
  Gauge,
  Globe2,
  Languages,
  LayoutDashboard,
  PhoneCall,
  Plug,
  ShieldCheck,
  Users,
  Wrench,
} from 'lucide-react';
import PropertyCard from './components/properties/PropertyCard';
import { HeroCall, Handset } from './components/home/HeroCall';
import { HowItWorksStory } from './components/home/HowItWorksStory';
import { Avatar, ChatLoop, CountUp, LiveWave, Parallax, Reveal, ToolCallDemo, Words } from './components/home/motion';
import { CATALOGUE, formatInr, getProperty, operatingCities } from './lib/voice/catalogue';
import type { Property } from './lib/types';

const HEADLINE = ['She', 'talks', 'to', 'property', 'buyers', 'and', 'speaks'];

/* One of each kind she sells, so the strip shows the spread rather than four towers. */
const FEATURED = ['prop-002', 'prop-003', 'prop-005', 'prop-004'].map((id) => getProperty(id)).filter((p): p is Property => Boolean(p));

const STORY = getProperty('prop-002');

export default function HomePage() {
  const cheapest = Math.min(...CATALOGUE.map((p) => p.price));
  const dearest = Math.max(...CATALOGUE.map((p) => p.price));
  const cities = operatingCities();

  return (
    <div className="hp-root" style={{ background: 'var(--bg-primary)', padding: '84px clamp(10px, 1.6vw, 24px) 24px' }}>
      <div style={{ maxWidth: 1440, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* ---------------- Hero ---------------- */}
        <section className="hp-card" style={{ overflow: 'hidden' }}>
          <div className="grid gap-4 p-2.5 sm:p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-8">
            <div className="flex flex-col px-2.5 pt-8 pb-6 sm:px-4 lg:pt-14 lg:pb-8 lg:pl-8">
              <div className="hp-fade-up" style={{ '--d': '0ms' } as React.CSSProperties}>
                <span className="hp-chip">
                  <Languages size={14} /> Hindi · Hinglish · English
                </span>
              </div>
              <p className="hp-fade-up" style={{ '--d': '80ms', marginTop: 24, fontSize: 15 } as React.CSSProperties}>
                Introducing Elena, an AI voice agent for Indian real estate
              </p>
              <h1 style={{ marginTop: 12, fontSize: 'clamp(2.6rem, 5.2vw, 4.4rem)', lineHeight: 1.06, letterSpacing: '-0.02em' }}>
                {HEADLINE.map((w, i) => (
                  <span key={i}>
                    <span className="hp-word-in" style={{ '--w': i } as React.CSSProperties}>
                      {w}
                    </span>{' '}
                  </span>
                ))}
                <span className="hp-word-in" style={{ '--w': HEADLINE.length } as React.CSSProperties}>
                  <span className="hp-highlight hp-highlight-in" style={{ '--d': '0.95s' } as React.CSSProperties}>
                    हिंदी
                  </span>
                </span>
              </h1>
              <p className="hp-fade-up" style={{ '--d': '700ms', marginTop: 24, maxWidth: '50ch', fontSize: 16, lineHeight: 1.65, color: 'var(--text-muted)' } as React.CSSProperties}>
                Elena takes calls from buyers across India. She works out what they want, shows the flats that actually
                fit the budget, pulls live land rates when they ask, answers whatever they interrupt her with, books
                the site visit and leaves a scored lead behind. Speech in, speech out — no robot pauses in between.
              </p>

              <div className="hp-fade-up" style={{ '--d': '850ms', marginTop: 36, display: 'flex', flexWrap: 'wrap', gap: 12 } as React.CSSProperties}>
                <Link href="/agent" className="btn btn-rust" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '16px 28px' }}>
                  <PhoneCall size={16} aria-hidden /> Talk to her now
                </Link>
                <a href="#how-it-works" className="btn btn-outlined-dark" style={{ display: 'inline-flex', alignItems: 'center', padding: '16px 28px' }}>
                  How it works
                </a>
              </div>

              <div className="hidden sm:flex" style={{ marginTop: 12, marginLeft: 112, alignItems: 'flex-start', gap: 4, color: 'var(--text-muted)' }} aria-hidden>
                <svg width="38" height="30" viewBox="0 0 38 30" fill="none" style={{ marginTop: 2 }}>
                  <path d="M36 26C24 27 10 22 6 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" className="hp-draw-in" style={{ '--d': '1.35s' } as React.CSSProperties} />
                  <path d="M2.5 10 6 4.5l4.5 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className="hp-draw-in" style={{ '--d': '1.85s' } as React.CSSProperties} />
                </svg>
                <span className="hp-fade-up hp-hand" style={{ '--d': '1.6s' } as React.CSSProperties}>
                  interrupt her — she stops mid-word
                </span>
              </div>

              <div className="hp-fade-up" style={{ '--d': '1.1s', marginTop: 'auto', paddingTop: 48 } as React.CSSProperties}>
                <p className="vc-label">Runs on</p>
                <ul style={{ listStyle: 'none', marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: '8px 32px', fontSize: 15, fontWeight: 500, color: 'rgba(107,101,96,0.8)' }}>
                  <li>Gemini Live</li>
                  <li>Google Search</li>
                  <li>FastAPI</li>
                  <li>Vercel</li>
                </ul>
              </div>
            </div>

            <HeroCall />
          </div>
        </section>

        {/* ---------------- Capabilities ---------------- */}
        <section className="hp-card" style={{ overflow: 'hidden', padding: 'clamp(48px, 5vw, 64px) clamp(20px, 3vw, 40px)' }}>
          <div className="grid gap-6 lg:grid-cols-2 lg:items-end">
            <Reveal as="h2" from="words" className="hp-h2" style={{ maxWidth: '16ch' }}>
              <Words text="Qualifies the buyer while she talks" />
            </Reveal>
            <Reveal as="p" delay={200} className="lg:justify-self-end" style={{ maxWidth: '52ch', fontSize: 14.5, lineHeight: 1.7, color: 'var(--text-muted)' }}>
              No script, no IVR tree, no &ldquo;press 1 for sales&rdquo;. City, configuration, budget, purpose, timeline
              and contact details land in the CRM through tool calls during the conversation — not extracted afterwards.
            </Reveal>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" style={{ marginTop: 40 }}>
            <FeatureCard delay={0} title="Speaks the way buyers speak" body="Hindi, Hinglish and Indian English, switching mid-sentence to follow the caller.">
              <ChatLoop
                lines={[
                  { text: 'नमस्ते! बजट कितना रखा है?', side: 'left', tone: 'rust', tag: 'Hindi' },
                  { text: 'Budget 1.25 crore tak hai', side: 'right', tone: 'white', tag: 'Hinglish' },
                  { text: 'Is it ready to move?', side: 'right', tone: 'pale', tag: 'English' },
                  { text: 'Haan ji, ready to move hai.', side: 'left', tone: 'rust', tag: 'Hinglish' },
                ]}
              />
            </FeatureCard>

            <FeatureCard delay={120} title="Stops when you interrupt" body="Talk over her and she goes quiet within one audio frame, then answers what you asked.">
              <ChatLoop
                stepMs={1300}
                lines={[
                  { text: <>Possession December 20<span style={{ opacity: 0.5 }}>—</span></>, side: 'left', tone: 'white' },
                  { text: 'Aur RERA registered hai?', side: 'right', tone: 'rust' },
                  { text: 'Ji haan — RERA number abhi bata deti hoon.', side: 'left', tone: 'white' },
                ]}
              />
              <div style={{ marginTop: 12 }}>
                <LiveWave />
              </div>
            </FeatureCard>

            <FeatureCard delay={240} title="Writes the lead as she goes" body="Every fact she learns is a tool call, so a dropped call still leaves a partial lead.">
              <ToolCallDemo />
            </FeatureCard>

            <FeatureCard delay={360} title="Sells only what exists" body="Every price, floor and distance comes from the listing. If it isn't there, she says she'll confirm.">
              {STORY ? (
                <div style={{ background: 'var(--white)', padding: 14, borderRadius: 16, boxShadow: '0 12px 30px -22px rgba(26,26,24,0.35)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Avatar elena size={24} />
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontSize: 12, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{STORY.title}</p>
                      <p style={{ fontSize: 10, color: 'var(--text-muted)' }}>RERA {STORY.rera}</p>
                    </div>
                  </div>
                  <dl style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 11 }}>
                    {[
                      [`${STORY.bhk}BHK`, STORY.priceLabel],
                      ['Status', STORY.status],
                      ['Facing', STORY.facing],
                      ['Guaranteed returns', 'never promised'],
                    ].map(([k, v], i) => (
                      <div key={k} className="hp-seq" style={{ '--i': i, display: 'flex', alignItems: 'center', gap: 8 } as React.CSSProperties}>
                        <span style={{ display: 'flex', width: 16, height: 16, flexShrink: 0, alignItems: 'center', justifyContent: 'center', borderRadius: '50%', color: 'var(--white)', background: i === 3 ? 'var(--text-muted)' : 'var(--text-accent)' }}>
                          <Check size={10} strokeWidth={3.5} aria-hidden />
                        </span>
                        <dt style={{ flex: 1, color: 'var(--text-muted)' }}>{k}</dt>
                        <dd style={{ fontWeight: 500 }}>{v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ) : null}
            </FeatureCard>
          </div>
        </section>

        {/* ---------------- What buyers ask ---------------- */}
        <section className="hp-card" style={{ position: 'relative', overflow: 'hidden', paddingTop: 20, paddingBottom: 'clamp(56px, 6vw, 80px)' }}>
          <Marquee />

          <Reveal style={{ position: 'relative', padding: 'clamp(48px, 6vw, 80px) clamp(20px, 3vw, 40px) 0' }}>
            <FloatingAsk i={0} speed={0.22} pos={{ top: 48, left: '6%' }} name="Rohit Sharma" tone="pale">
              Possession kab tak hai?
            </FloatingAsk>
            <FloatingAsk i={1} speed={-0.14} pos={{ top: 80, right: '7%' }} name="Anita Kapoor" tone="rust" right drift>
              Is it RERA registered?
            </FloatingAsk>
            <FloatingAsk i={2} speed={-0.2} pos={{ bottom: '2%', left: '4%' }} name="Mohan Pillai" tone="white" drift>
              क्या लोन मिल जाएगा?
            </FloatingAsk>
            <FloatingAsk i={3} speed={0.16} pos={{ bottom: '6%', right: '5%' }} name="Neha Verma" tone="pale" right>
              Noida mein plot ka rate kya hai?
            </FloatingAsk>

            <div style={{ position: 'relative', margin: '0 auto', maxWidth: 680, paddingBottom: 16, textAlign: 'center' }}>
              <span className="hp-chip">
                <Users size={14} /> What buyers ask her
              </span>
              <Reveal as="h2" from="words" delay={150} className="hp-h2" style={{ marginTop: 20 }}>
                <Words text="Every enquiry gets a real conversation, in the buyer’s own language" />
              </Reveal>
            </div>
          </Reveal>

          <Reveal delay={150} style={{ position: 'relative', margin: '48px auto 0', maxWidth: 920, padding: '0 clamp(20px, 3vw, 40px)' }}>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { k: 'Languages', n: 3, note: 'Hindi · Hinglish · English' },
                { k: 'Listings', n: CATALOGUE.length, note: `${formatInr(cheapest)} – ${formatInr(dearest)}` },
                { k: 'Cities', n: cities.length, note: cities.join(' · ') },
                { k: 'Lead fields', n: 14, note: 'Captured live on every call' },
              ].map((s) => (
                <div key={s.k} className="hp-wash-soft" style={{ padding: 20 }}>
                  <dt className="vc-label">{s.k}</dt>
                  <dd style={{ marginTop: 8, fontFamily: 'var(--font-serif)', fontSize: 38, lineHeight: 1, fontWeight: 500 }}>
                    <CountUp value={s.n} />
                  </dd>
                  <dd style={{ marginTop: 8, fontSize: 11.5, lineHeight: 1.4, color: 'var(--text-muted)' }}>{s.note}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </section>

        {/* ---------------- How a call becomes a lead ---------------- */}
        <div id="how-it-works" style={{ scrollMarginTop: 80 }} />
        <HowItWorksStory
          steps={[
            {
              title: 'She takes the call',
              body: 'Press call in the browser and she picks up in a second — the same agent and the same tools behind every conversation.',
              stage: 'linear-gradient(160deg, #F7F2EC 0%, #EADFD2 100%)',
              visual: (
                <div style={{ position: 'relative', display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
                  {[620, 460, 320].map((s) => (
                    <span key={s} style={{ position: 'absolute', width: s, height: s, borderRadius: '50%', border: '1px solid rgba(181,72,26,0.12)' }} aria-hidden />
                  ))}
                  <span className="hp-glow hp-how-glow" style={{ bottom: '10%' }} aria-hidden />
                  <div className="hp-how-phone">
                    <Handset seconds={12} />
                  </div>
                  <span className="hp-seq hp-callbar" style={{ '--i': 2, position: 'absolute', top: 32, left: 32 } as React.CSSProperties}>
                    <PhoneCall size={14} color="var(--text-accent)" aria-hidden /> Inbound · Browser call
                  </span>
                </div>
              ),
            },
            {
              title: 'Real-time transcription',
              body: 'Both sides transcribed as they speak, in the script they were spoken in — Hindi stays Hindi.',
              stage: '#EFE4D8',
              visual: (
                <div style={{ position: 'relative', display: 'flex', height: '100%', flexDirection: 'column', justifyContent: 'center', padding: '0 56px' }}>
                  <div style={{ margin: '0 auto', width: '100%', maxWidth: 560, display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <TranscriptRow big i={0} who="caller" t="00:04">Haan ji, boliye</TranscriptRow>
                    <TranscriptRow big i={1} who="elena" t="00:06">Aap Pune mein ghar dekh rahe the — apne liye ya investment?</TranscriptRow>
                    <TranscriptRow big i={2} who="caller" t="00:11">Family ke liye, 3BHK chahiye. Budget 1.25 crore tak.</TranscriptRow>
                    <TranscriptRow big i={3} who="elena" t="00:15">Toh The Green Residences dekhiye — Koregaon Park, 3BHK ₹1.2 crore.</TranscriptRow>
                  </div>
                  <div className="hp-seq" style={{ '--i': 4, position: 'absolute', left: 0, right: 0, bottom: 40, display: 'flex', justifyContent: 'center' } as React.CSSProperties}>
                    <LiveWave bars={44} height={40} />
                  </div>
                </div>
              ),
            },
            {
              title: 'A scored lead, not a recording',
              body: 'Summary, objections, next action and a 0–100 score, written the moment she hangs up.',
              stage: '#F7F2EC',
              visual: (
                <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ width: 400, transform: 'scale(1.32)', transformOrigin: 'center' }}>
                    <SummaryMock />
                  </div>
                </div>
              ),
            },
            {
              title: 'Site visits, lined up',
              body: 'Visits she agrees on the call land on the board with the day and time the buyer asked for.',
              stage: '#E6D3C2',
              visual: (
                <div style={{ position: 'relative', height: '100%' }}>
                  <div style={{ position: 'absolute', top: '50%', left: '10%', width: 620, transform: 'translateY(-50%) scale(1.38)', transformOrigin: 'left center' }}>
                    <CalendarMock />
                  </div>
                </div>
              ),
            },
          ]}
        />

        {/* Below lg: the same story as plain cards. */}
        <section className="hp-card lg:hidden" style={{ padding: '48px 20px' }}>
          <Reveal>
            <span className="hp-chip">How it works</span>
            <h2 className="hp-h2" style={{ marginTop: 20, maxWidth: '18ch' }}>How a phone call becomes a scored lead</h2>
          </Reveal>
          <div className="grid gap-3" style={{ marginTop: 40 }}>
            <StepCard step="01" title="She takes the call" body="Press call in the browser and she picks up in a second.">
              <div className="hp-seq" style={{ transform: 'scale(0.62)', margin: '-100px 0' }}>
                <Handset seconds={12} />
              </div>
            </StepCard>
            <StepCard step="02" title="Real-time transcription" body="Both sides transcribed as they speak, in the script they were spoken in.">
              <div style={{ width: '100%', maxWidth: 380, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <TranscriptRow i={0} who="caller" t="00:04">Haan ji, boliye</TranscriptRow>
                <TranscriptRow i={1} who="elena" t="00:06">Aap Pune mein ghar dekh rahe the — apne liye ya investment?</TranscriptRow>
                <TranscriptRow i={2} who="caller" t="00:11">Family ke liye, 3BHK chahiye</TranscriptRow>
              </div>
            </StepCard>
            <StepCard step="03" title="A scored lead, not a recording" body="Summary, objections, next action and a 0–100 score, written as soon as she hangs up.">
              <div className="hp-seq" style={{ width: '100%', maxWidth: 360 }}>
                <SummaryMock />
              </div>
            </StepCard>
            <StepCard step="04" title="Site visits, lined up" body="Visits she agrees on the call land on the board with the time the buyer asked for.">
              <div className="hp-seq" style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
                <CalendarMock />
              </div>
            </StepCard>
          </div>
        </section>

        {/* ---------------- Catalogue ---------------- */}
        <section className="hp-card" style={{ padding: 'clamp(48px, 5vw, 64px) clamp(20px, 3vw, 40px)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 24 }}>
            <div>
              <span className="hp-chip">What she can show you</span>
              <Reveal as="h2" from="words" className="hp-h2" style={{ marginTop: 20 }}>
                <Words text={`${CATALOGUE.length} listings across ${cities.length} cities`} />
              </Reveal>
              <Reveal as="p" delay={250} style={{ marginTop: 12, maxWidth: '62ch', fontSize: 14.5, lineHeight: 1.7, color: 'var(--text-muted)' }}>
                Spread across budgets and property types, so changing your budget mid-call genuinely changes what she
                recommends — and every card she mentions opens the full listing.
              </Reveal>
            </div>
            <Link href="/properties" className="btn btn-outlined-dark" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              See every listing <ArrowRight size={16} aria-hidden />
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" style={{ marginTop: 40 }}>
            {FEATURED.map((p, i) => (
              <Reveal key={p.id} from="rise" delay={i * 120} style={{ display: 'flex' }}>
                <div className="hp-prop" style={{ width: '100%' }}>
                  <PropertyCard property={p} index={i} />
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ---------------- Honesty ---------------- */}
        <section className="hp-card" style={{ padding: 'clamp(48px, 5vw, 64px) clamp(20px, 3vw, 40px)' }}>
          <div style={{ textAlign: 'center' }}>
            <span className="hp-chip">
              <Check size={14} /> What is real, what is not
            </span>
            <Reveal as="h2" from="words" className="hp-h2" style={{ margin: '20px auto 0', maxWidth: '20ch' }}>
              <Words text="No part of this pretends to be more than it is" />
            </Reveal>
          </div>

          <div className="grid gap-3 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]" style={{ marginTop: 40 }}>
            <Reveal from="rise" className="hp-wash" style={{ padding: 'clamp(24px, 3vw, 32px)' }}>
              <p style={{ fontFamily: 'var(--font-serif)', fontSize: 22, fontWeight: 500 }}>Functional</p>
              <ul style={{ listStyle: 'none', marginTop: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[
                  'Live two-way voice with interruption',
                  'Hindi / Hinglish / English switching',
                  'Requirement capture via tool calls',
                  'Listing matching against real budgets',
                  'Live land and market rates via Google Search',
                  'Lead storage, call summaries and scoring',
                ].map((l, i) => (
                  <li key={l} className="hp-seq" style={{ '--i': i * 0.45, display: 'flex', alignItems: 'flex-start', gap: 12, fontSize: 14, lineHeight: 1.4, color: 'var(--text-muted)' } as React.CSSProperties}>
                    <span style={{ display: 'flex', width: 20, height: 20, flexShrink: 0, alignItems: 'center', justifyContent: 'center', borderRadius: '50%', background: 'var(--text-accent)', color: 'var(--white)' }}>
                      <Check size={12} strokeWidth={3} aria-hidden />
                    </span>
                    {l}
                  </li>
                ))}
              </ul>
            </Reveal>

            <Reveal from="rise" delay={150} style={{ background: 'linear-gradient(150deg, #C45A28 0%, #A8441A 100%)', color: 'var(--white)', padding: 'clamp(24px, 3vw, 32px)', borderRadius: 24 }}>
              <p style={{ fontFamily: 'var(--font-serif)', fontSize: 22, fontWeight: 500 }}>Simulated</p>
              <div className="grid gap-x-8 gap-y-7 sm:grid-cols-2" style={{ marginTop: 24 }}>
                {[
                  { icon: Building2, t: 'The listings', b: `All ${CATALOGUE.length} listings are demo data for this showcase.` },
                  { icon: BadgeCheck, t: 'RERA numbers', b: 'Placeholders, not real registrations.' },
                  { icon: CalendarDays, t: 'Site visits', b: 'Recorded on the lead, not booked in a calendar.' },
                  { icon: Globe2, t: 'Phone line', b: 'Calls happen in the browser — no telephony dialler.' },
                  { icon: Plug, t: 'Integrations', b: 'No external CRM is connected.' },
                ].map(({ icon: Icon, t, b }, i) => (
                  <div key={t} className="hp-seq" style={{ '--i': i * 0.5 } as React.CSSProperties}>
                    <span style={{ display: 'flex', width: 36, height: 36, alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.15)', borderRadius: 12 }}>
                      <Icon size={18} aria-hidden />
                    </span>
                    <p style={{ marginTop: 12, fontSize: 14.5, fontWeight: 500 }}>{t}</p>
                    <p style={{ marginTop: 4, fontSize: 13, lineHeight: 1.6, color: 'rgba(255,255,255,0.78)' }}>{b}</p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* ---------------- CTA ---------------- */}
        <section className="hp-card" style={{ padding: 'clamp(10px, 1.2vw, 16px)' }}>
          <Reveal className="hp-wash" style={{ position: 'relative', overflow: 'hidden', padding: 'clamp(64px, 7vw, 80px) 24px', textAlign: 'center' }}>
            <Orbit />
            <Reveal as="h2" from="words" delay={200} className="hp-h2" style={{ margin: '32px auto 0', maxWidth: '20ch' }}>
              <Words text="Ask her for a 3BHK. Then change your mind." />
            </Reveal>
            <p style={{ margin: '16px auto 0', maxWidth: '52ch', fontSize: 15, lineHeight: 1.7, color: 'var(--text-muted)' }}>
              Change the budget, change the city, ask what a plot in Noida costs today, interrupt her halfway through.
              That is the interesting part.
            </p>
            <Link href="/agent" className="btn btn-rust" style={{ marginTop: 32, display: 'inline-flex', alignItems: 'center', gap: 8, padding: '16px 28px' }}>
              <PhoneCall size={16} aria-hidden /> Start a call
            </Link>
          </Reveal>
        </section>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

function FeatureCard({ title, body, delay, children }: { title: string; body: string; delay: number; children: React.ReactNode }) {
  return (
    <Reveal from="rise" delay={delay} className="hp-wash" style={{ display: 'flex', flexDirection: 'column', minHeight: 380, padding: 20 }}>
      <h3 style={{ fontSize: 20, lineHeight: 1.2 }}>{title}</h3>
      <p style={{ marginTop: 8, fontSize: 13, lineHeight: 1.6, color: 'var(--text-muted)' }}>{body}</p>
      <div style={{ marginTop: 'auto', paddingTop: 24 }}>{children}</div>
    </Reveal>
  );
}

const MARQUEE = [
  { icon: Languages, t: 'Hinglish', solid: false },
  { icon: Ear, t: 'Barge-in', solid: true },
  { icon: Wrench, t: 'Tool calls', solid: false },
  { icon: Gauge, t: 'Lead scoring', solid: true },
  { icon: CalendarDays, t: 'Site visits', solid: false },
  { icon: Globe2, t: 'Live land rates', solid: true },
  { icon: ShieldCheck, t: 'Grounded facts', solid: false },
];

function Marquee() {
  const row = (hidden: boolean) => (
    <ul style={{ listStyle: 'none', display: 'flex', flexShrink: 0, alignItems: 'center', gap: 40, paddingRight: 40 }} aria-hidden={hidden || undefined}>
      {MARQUEE.map(({ icon: Icon, t, solid }) => (
        <li key={t} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
          <span style={{ display: 'flex', width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: '50%', background: solid ? 'var(--text-accent)' : 'var(--bg-primary)', color: solid ? 'var(--white)' : 'var(--text-accent)' }}>
            <Icon size={16} aria-hidden />
          </span>
          {t}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="hp-marquee-mask">
      <div className="hp-marquee" style={{ display: 'flex', width: 'max-content' }}>
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

function FloatingAsk({
  pos,
  name,
  tone,
  right,
  drift,
  i,
  speed,
  children,
}: {
  pos: React.CSSProperties;
  name: string;
  tone: 'rust' | 'pale' | 'white';
  right?: boolean;
  drift?: boolean;
  i: number;
  speed: number;
  children: React.ReactNode;
}) {
  return (
    <div className="hidden xl:block" style={{ position: 'absolute', ...pos }} aria-hidden>
      <Parallax speed={speed}>
        <div className="hp-drift" style={drift ? { animationDelay: '-3s' } : undefined}>
          <div className="hp-seq" style={{ '--i': i, display: 'flex', alignItems: 'center', gap: 8, flexDirection: right ? 'row-reverse' : 'row' } as React.CSSProperties}>
            <Avatar name={name} size={36} ring />
            <span className={`hp-ask hp-chat-${tone}`}>{children}</span>
          </div>
        </div>
      </Parallax>
    </div>
  );
}

function StepCard({ step, title, body, children }: { step: string; title: string; body: string; children: React.ReactNode }) {
  return (
    <Reveal className="hp-wash-soft" style={{ display: 'flex', flexDirection: 'column', gap: 20, padding: 12 }}>
      <div style={{ display: 'flex', gap: 20, padding: '12px 12px 0' }}>
        <span className="vc-mono" style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-accent)' }}>{step}</span>
        <div>
          <h3 style={{ fontSize: 20 }}>{title}</h3>
          <p style={{ marginTop: 6, fontSize: 13.5, lineHeight: 1.6, color: 'var(--text-muted)' }}>{body}</p>
        </div>
      </div>
      <div className="hp-wash" style={{ position: 'relative', display: 'flex', minHeight: 300, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', padding: 20 }}>
        {children}
      </div>
    </Reveal>
  );
}

function TranscriptRow({ who, t, i, big, children }: { who: 'elena' | 'caller'; t: string; i: number; big?: boolean; children: React.ReactNode }) {
  const isElena = who === 'elena';
  return (
    <div className="hp-seq" style={{ '--i': i, display: 'flex', alignItems: 'flex-end', gap: 8, flexDirection: isElena ? 'row-reverse' : 'row' } as React.CSSProperties}>
      <Avatar elena={isElena} name="Rahul Verma" size={big ? 34 : 24} />
      <p className="hp-line hp-line-elena" style={{ maxWidth: '78%', fontSize: big ? 14.5 : 12, padding: big ? '12px 16px' : '8px 12px' }}>
        {children}
        <span className="vc-mono" style={{ marginLeft: 8, fontSize: 9, color: 'var(--text-muted)' }}>{t}</span>
      </p>
    </div>
  );
}

function ScoreRing({ value, size = 46 }: { value: number; size?: number }) {
  const stroke = 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ marginLeft: 'auto', flexShrink: 0 }} aria-label={`Score ${value}`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EBDDD0" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--text-accent)" strokeWidth={stroke} strokeDasharray={`${(value / 100) * c} ${c}`} strokeLinecap="round" transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="54%" textAnchor="middle" dominantBaseline="middle" style={{ fontSize: 12, fontWeight: 500, fill: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>
        {value}
      </text>
    </svg>
  );
}

function SummaryMock() {
  return (
    <div style={{ width: '100%', maxWidth: 360, background: 'var(--white)', padding: 18, borderRadius: 20, boxShadow: '0 24px 50px -30px rgba(26,26,24,0.4)', border: '1px solid rgba(26,26,24,0.05)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Avatar name="Rahul Verma" size={36} />
        <div style={{ minWidth: 0 }}>
          <p style={{ fontSize: 13, fontWeight: 500 }}>Rahul Verma</p>
          <p className="vc-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>+91 98100•••45 · New lead</p>
        </div>
        <ScoreRing value={90} />
      </div>
      <div className="hp-seq" style={{ '--i': 0, marginTop: 12, background: 'var(--bg-primary)', padding: '8px 12px', borderRadius: 12 } as React.CSSProperties}>
        <p style={{ fontSize: 10, fontWeight: 500, color: 'var(--text-accent)' }}>Call summary</p>
        <p style={{ marginTop: 2, fontSize: 11, lineHeight: 1.45, color: 'var(--text-muted)' }}>
          3BHK in Koregaon Park up to ₹1.25 Cr, for the family. Asked about possession and RERA; wants a Saturday visit.
        </p>
      </div>
      <dl style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11 }}>
        {[
          ['Budget', 'Up to ₹1.25 Cr'],
          ['Matched', 'The Green Residences'],
          ['Timeline', '3–6 months'],
        ].map(([k, v], i) => (
          <div key={k} className="hp-seq" style={{ '--i': 1 + i, display: 'flex', justifyContent: 'space-between' } as React.CSSProperties}>
            <dt style={{ color: 'var(--text-muted)' }}>{k}</dt>
            <dd style={{ fontWeight: 500 }}>{v}</dd>
          </div>
        ))}
      </dl>
      <div className="hp-seq" style={{ '--i': 4, marginTop: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 } as React.CSSProperties}>
        <span style={{ display: 'flex', height: 32, alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(26,26,24,0.12)', borderRadius: 999, fontSize: 11.5, fontWeight: 500 }}>Call back</span>
        <span style={{ display: 'flex', height: 32, alignItems: 'center', justifyContent: 'center', background: 'var(--text-accent)', color: 'var(--white)', borderRadius: 999, fontSize: 11.5, fontWeight: 500 }}>Book visit</span>
      </div>
    </div>
  );
}

const VISITS: Record<string, { who: string; where: string; when: string; tone: 'rust' | 'ink' | 'pale'; i: number }[]> = {
  Fri: [{ who: 'Neha', where: 'Aparna Serene Park', when: 'Evening', tone: 'pale', i: 2 }],
  Sat: [
    { who: 'Rahul', where: 'The Green Residences', when: 'Morning', tone: 'rust', i: 0 },
    { who: 'Anita', where: 'Sobha Neopolis', when: 'Afternoon', tone: 'ink', i: 3 },
  ],
  Sun: [{ who: 'Mohan', where: 'Whitefield Manor', when: '11 am', tone: 'rust', i: 1 }],
};
const TONE: Record<'rust' | 'ink' | 'pale', React.CSSProperties> = {
  rust: { background: 'var(--text-accent)', color: 'var(--white)' },
  ink: { background: 'var(--bg-dark)', color: 'var(--white)' },
  pale: { background: '#EBDDD0', color: 'var(--text-primary)' },
};

function CalendarMock() {
  const days = ['Thu', 'Fri', 'Sat', 'Sun'];
  return (
    <div style={{ display: 'flex', width: '100%', maxWidth: 520, overflow: 'hidden', background: 'var(--white)', fontSize: 10.5, borderRadius: 20, boxShadow: '0 24px 50px -30px rgba(26,26,24,0.4)', border: '1px solid rgba(26,26,24,0.05)' }}>
      <div className="hidden sm:block" style={{ width: 112, flexShrink: 0, borderRight: '1px solid var(--bg-primary)', padding: 12 }}>
        <span style={{ fontFamily: 'var(--font-serif)', fontSize: 13, fontWeight: 500, color: 'var(--text-accent)' }}>Elena</span>
        <ul style={{ listStyle: 'none', marginTop: 16, display: 'flex', flexDirection: 'column', gap: 4, color: 'var(--text-muted)' }}>
          {(
            [
              [LayoutDashboard, 'Dashboard'],
              [Users, 'Leads'],
              [CalendarDays, 'Site visits'],
            ] as const
          ).map(([Icon, l], i) => (
            <li key={l} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 6px', borderRadius: 8, ...(i === 2 ? { background: 'var(--bg-primary)', color: 'var(--text-accent)', fontWeight: 500 } : {}) }}>
              <Icon size={12} aria-hidden />
              {l}
            </li>
          ))}
        </ul>
      </div>
      <div style={{ minWidth: 0, flex: 1, padding: 12 }}>
        <p style={{ fontSize: 12, fontWeight: 500 }}>Site visits</p>
        <p style={{ color: 'var(--text-muted)' }}>This week</p>
        <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
          {days.map((d) => (
            <div key={d}>
              <p style={{ textAlign: 'center', fontWeight: 500, color: 'var(--text-muted)' }}>{d}</p>
              <div style={{ marginTop: 6, height: 150, display: 'flex', flexDirection: 'column', gap: 6, background: 'var(--bg-primary)', padding: 4, borderRadius: 10 }}>
                {(VISITS[d] ?? []).map((v) => (
                  <span key={v.who} className="hp-seq" style={{ '--i': v.i, display: 'block', padding: '6px', borderRadius: 8, lineHeight: 1.25, ...TONE[v.tone] } as React.CSSProperties}>
                    <span style={{ display: 'block', fontWeight: 500 }}>{v.who}</span>
                    <span style={{ display: 'block', opacity: 0.85, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{v.where}</span>
                    <span style={{ display: 'block', opacity: 0.7 }}>{v.when}</span>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Orbit() {
  return (
    <div style={{ position: 'relative', margin: '0 auto', width: 170, height: 170 }} aria-hidden>
      <span className="hp-spin" style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '1px dashed rgba(181,72,26,0.3)' }} />
      <span style={{ position: 'absolute', inset: 26, borderRadius: '50%', border: '1px solid rgba(181,72,26,0.2)' }} />
      <span style={{ position: 'absolute', inset: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', background: 'var(--white)' }}>
        <span className="vc-live-ring" style={{ borderRadius: '50%' }}>
          <Avatar elena size={52} />
        </span>
      </span>
      <div className="hp-orbit" style={{ position: 'absolute', inset: 0 }}>
        {[
          { name: 'Rohit Sharma', pos: { top: -12, left: 70 } },
          { name: 'Neha Verma', pos: { top: 100, right: -12 } },
          { name: 'Mohan Pillai', pos: { bottom: 12, left: 0 } },
        ].map((a) => (
          <span key={a.name} className="hp-orbit-upright" style={{ position: 'absolute', ...a.pos }}>
            <Avatar name={a.name} size={32} ring />
          </span>
        ))}
      </div>
    </div>
  );
}

