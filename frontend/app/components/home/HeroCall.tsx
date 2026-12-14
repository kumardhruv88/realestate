'use client';

import { useEffect, useState } from 'react';
import { Grid3x3, MicOff, PhoneOff, Signal, Volume2, Wifi } from 'lucide-react';
import { Avatar } from './motion';

/**
 * The hero: a buyer's phone mid-call with Elena, the conversation surfacing
 * over it one line at a time. It has to say that she talks to people — so it
 * is a call screen, not a chat window.
 */

const EXCHANGE = [
  { who: 'elena', text: 'Namaste! Main Elena bol rahi hoon — bataiye, kaisi property dhundh rahe hain?', at: 2 },
  { who: 'caller', text: 'Pune mein ghar chahiye, apne family ke liye', at: 9 },
  { who: 'elena', text: 'Achha! Kaunsa area — Koregaon Park, Hinjewadi ya kahin aur?', at: 14 },
  { who: 'caller', text: '3BHK chahiye, budget around 1.25 crore tak', at: 22 },
  { who: 'elena', text: 'The Green Residences hai, Koregaon Park mein. 3BHK ₹1.2 Cr, ready to move.', at: 28 },
] as const;

const STEP_MS = 2600;
const VISIBLE = 3;

export const clock = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

export function HeroCall() {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let interval: ReturnType<typeof setInterval> | undefined;
    const start = setTimeout(
      () => {
        if (still) return setShown(EXCHANGE.length);
        setShown(1);
        // Hold on the full exchange for two beats, then ring again.
        interval = setInterval(() => setShown((n) => (n >= EXCHANGE.length + 2 ? 1 : n + 1)), STEP_MS);
      },
      still ? 0 : 1400,
    );
    return () => {
      clearTimeout(start);
      if (interval) clearInterval(interval);
    };
  }, []);

  const count = Math.min(shown, EXCHANGE.length);
  const first = Math.max(0, count - VISIBLE);
  const lines = EXCHANGE.slice(first, count).map((l, i) => ({ ...l, index: first + i }));
  const seconds = EXCHANGE[count - 1]?.at ?? 0;

  return (
    <div className="hp-wash hp-fade-up" style={{ position: 'relative', isolation: 'isolate', overflow: 'hidden', minHeight: 640, '--d': '0.2s' } as React.CSSProperties}>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-hidden>
        {[640, 470, 320].map((s) => (
          <span key={s} style={{ position: 'absolute', width: s, height: s, borderRadius: '50%', border: '1px solid rgba(181,72,26,0.12)' }} />
        ))}
        <span className="hp-glow" style={{ bottom: '8%' }} />
      </div>

      {/* Call bar */}
      <div className="hp-callbar" style={{ position: 'absolute', top: 16, left: 16, zIndex: 10 }}>
        <Avatar elena size={28} />
        <span style={{ fontWeight: 600 }}>Elena · AI Property Advisor</span>
        <span style={{ width: 1, height: 14, background: 'var(--border)' }} aria-hidden />
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span className="vc-live-dot" style={{ color: '#3C9A5F' }} aria-hidden />
          <span className="vc-mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{clock(seconds)}</span>
        </span>
      </div>

      {/* Spinning live mark */}
      <div className="hidden sm:flex" style={{ position: 'absolute', top: 16, right: 16, zIndex: 10, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }} aria-hidden>
        <span className="hp-spin" style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '1px dashed rgba(181,72,26,0.5)' }} />
        <Avatar elena size={36} />
      </div>

      {/* Handset */}
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: 24 }}>
        <div className="hp-drift">
          <div className="hp-phone-rise">
            <Handset seconds={seconds} />
          </div>
        </div>
      </div>

      {/* Transcript bubbles over the lower half */}
      <ol aria-label="Excerpt from a call" style={{ position: 'absolute', left: 16, right: 16, bottom: 24, zIndex: 10, margin: '0 auto', maxWidth: 520, display: 'flex', flexDirection: 'column', gap: 10, listStyle: 'none' }}>
        {lines.map((l) => {
          const isElena = l.who === 'elena';
          return (
            <li key={l.index} className="hp-bubble-in" style={{ display: 'flex', alignItems: 'flex-end', gap: 8, flexDirection: isElena ? 'row-reverse' : 'row', alignSelf: isElena ? 'flex-end' : 'flex-start' }}>
              <Avatar elena={isElena} name="Rahul Verma" size={30} ring />
              <p className={isElena ? 'hp-line hp-line-elena' : 'hp-line hp-line-caller'}>
                {l.text}
                <span className="vc-mono" style={{ marginLeft: 8, fontSize: 9.5, opacity: 0.65 }}>{clock(l.at)}</span>
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function Handset({ seconds }: { seconds: number }) {
  return (
    <div style={{ width: 256, borderRadius: 44, background: 'var(--bg-dark)', padding: 7, boxShadow: '0 50px 80px -40px rgba(26,26,24,0.7)' }}>
      <div style={{ position: 'relative', height: 520, overflow: 'hidden', borderRadius: 37, background: 'linear-gradient(180deg, #C9602F 0%, #A8441A 45%, #3A1F14 100%)', padding: '0 20px', textAlign: 'center', color: 'var(--white)' }}>
        <div style={{ position: 'absolute', top: 10, left: '50%', width: 84, height: 22, transform: 'translateX(-50%)', borderRadius: 999, background: 'var(--bg-dark)' }} />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, paddingLeft: 12, fontSize: 11, fontWeight: 600 }}>
          <span>9:41</span>
          <span style={{ display: 'flex', gap: 4, paddingRight: 4 }}>
            <Signal size={12} aria-hidden />
            <Wifi size={12} aria-hidden />
          </span>
        </div>

        <p style={{ marginTop: 48, fontSize: 11, opacity: 0.75, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Property advisor</p>
        <div style={{ position: 'relative', margin: '20px auto 0', width: 92, height: 92 }}>
          <span className="vc-live-ring" style={{ position: 'absolute', inset: 0, borderRadius: '50%' }} />
          <span style={{ display: 'flex', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', background: 'rgba(255,255,255,0.15)', boxShadow: '0 0 0 10px rgba(255,255,255,0.08)', fontFamily: 'var(--font-serif)', fontSize: 40, fontStyle: 'italic' }}>
            E
          </span>
        </div>
        <p style={{ marginTop: 20, fontFamily: 'var(--font-serif)', fontSize: 24, fontWeight: 600 }}>Elena</p>
        <p className="vc-mono" style={{ marginTop: 4, fontSize: 12, opacity: 0.75 }}>{clock(seconds)}</p>

        <div style={{ marginTop: 24, display: 'flex', justifyContent: 'center' }}>
          <LiveBars />
        </div>

        <div style={{ position: 'absolute', left: 24, right: 24, bottom: 32 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
            {(
              [
                [MicOff, 'mute'],
                [Grid3x3, 'keypad'],
                [Volume2, 'speaker'],
              ] as const
            ).map(([Icon, label]) => (
              <span key={label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <span style={{ display: 'flex', width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: '50%', background: 'rgba(255,255,255,0.15)' }}>
                  <Icon size={20} aria-hidden />
                </span>
                <span style={{ fontSize: 10, opacity: 0.7 }}>{label}</span>
              </span>
            ))}
          </div>
          <span style={{ margin: '20px auto 0', display: 'flex', width: 56, height: 56, alignItems: 'center', justifyContent: 'center', borderRadius: '50%', background: '#D9443A' }}>
            <PhoneOff size={24} aria-hidden />
          </span>
        </div>
      </div>
    </div>
  );
}

function LiveBars() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 3, height: 28 }} aria-hidden>
      {Array.from({ length: 22 }, (_, i) => (
        <span key={i} className="hp-eq" style={{ width: 3, height: 6 + ((i * 7) % 18), background: 'rgba(255,255,255,0.85)', animationDelay: `${(i % 7) * 0.11}s` }} />
      ))}
    </div>
  );
}
