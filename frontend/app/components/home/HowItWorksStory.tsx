'use client';

import { useEffect, useRef, useState } from 'react';

export interface HowStep {
  title: string;
  body: string;
  /** Background of the stage while this step is on it. */
  stage: string;
  visual: React.ReactNode;
}

/**
 * "How it works" as a pinned scroll story: the section sticks to the viewport
 * and scrolling moves it through the steps — the title blurs in on the left,
 * the next visual slides in from the right and its parts play in order. One
 * step per ~85vh of scroll. Desktop only; the page shows plain cards below lg.
 */
export function HowItWorksStory({ steps }: { steps: HowStep[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const travel = rect.height - window.innerHeight;
      const progress = travel > 0 ? Math.min(0.9999, Math.max(0, -rect.top / travel)) : 0;
      setActive(Math.floor(progress * steps.length));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [steps.length]);

  const goTo = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const travel = el.offsetHeight - window.innerHeight;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (travel * (i + 0.5)) / steps.length, behavior: 'smooth' });
  };
  const state = (i: number) => (i === active ? 'active' : i < active ? 'past' : 'next');

  return (
    <div ref={ref} className="hidden lg:block" style={{ position: 'relative', height: `${steps.length * 85 + 15}vh` }}>
      <div className="hp-card" style={{ position: 'sticky', top: 84, height: 'calc(100dvh - 96px)', maxHeight: 900, display: 'grid', gridTemplateColumns: 'minmax(0,0.78fr) minmax(0,1.22fr)', gap: 24, overflow: 'hidden', padding: 16 }}>
        <div style={{ display: 'flex', flexDirection: 'column', padding: '32px 32px' }}>
          <div>
            <span className="hp-chip">How it works</span>
          </div>
          <p style={{ marginTop: 20, fontSize: 14, color: 'var(--text-muted)' }}>How a phone call becomes a scored lead</p>

          <div style={{ position: 'relative', margin: 'auto 0', height: 240 }}>
            {steps.map((s, i) => (
              <div key={s.title} className="hp-how-title" data-state={state(i)} aria-hidden={i !== active}>
                <span className="vc-mono" style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-accent)' }}>{String(i + 1).padStart(2, '0')}</span>
                <h3 style={{ marginTop: 12, fontSize: 'clamp(2.4rem, 3.6vw, 3.2rem)', lineHeight: 1.06 }}>{s.title}</h3>
                <p style={{ marginTop: 16, maxWidth: '38ch', fontSize: 15, lineHeight: 1.65, color: 'var(--text-muted)' }}>{s.body}</p>
              </div>
            ))}
          </div>

          <ol style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 4 }}>
            {steps.map((s, i) => (
              <li key={s.title}>
                <button
                  onClick={() => goTo(i)}
                  aria-current={i === active ? 'step' : undefined}
                  style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', padding: '6px 0', border: 'none', background: 'none', cursor: 'pointer', textAlign: 'left', fontSize: 13, fontFamily: 'var(--font-sans)', fontWeight: i === active ? 500 : 300, color: i === active ? 'var(--text-primary)' : 'var(--text-muted)', transition: 'color .3s' }}
                >
                  <span style={{ height: 3, width: i === active ? 40 : 20, background: i === active ? 'var(--text-accent)' : 'var(--border)', transition: 'all .5s' }} />
                  {s.title}
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div style={{ position: 'relative', overflow: 'hidden' }}>
          {steps.map((s, i) => (
            <div key={s.title} className="hp-how-step" data-state={state(i)} aria-hidden={i !== active} style={{ background: s.stage }}>
              {s.visual}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
