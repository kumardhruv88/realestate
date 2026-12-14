'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * The homepage's moving parts: sections that blur up as they scroll in,
 * headings that fill word by word, chats that type inside the feature cards,
 * a tool call that writes itself, numbers that count up and bubbles that
 * drift against the scroll.
 *
 * Every loop waits until it is on screen and stops when it leaves. Reduced
 * motion gets the finished state, still.
 */

function prefersStill() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function useOnScreen<T extends Element>(threshold = 0.35) {
  const ref = useRef<T>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, on] as const;
}

/* ------------------------------------------------------------ Reveal */

type RevealTag = 'div' | 'section' | 'h2' | 'p' | 'ul';

/** Flips `data-in` the first time it scrolls into view; globals.css does the rest. */
export function Reveal({
  children,
  className,
  style,
  delay = 0,
  from = 'up',
  as: Tag = 'div',
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  delay?: number;
  from?: 'up' | 'rise' | 'words';
  as?: RevealTag;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.setAttribute('data-in', '');
          io.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -6% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag
      ref={ref as React.Ref<never>}
      data-reveal={from === 'up' ? '' : from}
      className={className}
      style={{ ...style, '--d': `${delay}ms` } as React.CSSProperties}
    >
      {children}
    </Tag>
  );
}

/** Splits a line into the words a `from="words"` reveal fills in, pale to ink. */
export function Words({ text }: { text: string }) {
  return (
    <>
      {text.split(' ').map((w, i) => (
        <span key={i}>
          <span className="hp-word" style={{ '--w': i } as React.CSSProperties}>
            {w}
          </span>{' '}
        </span>
      ))}
    </>
  );
}

/* ---------------------------------------------------------- ChatLoop */

export interface ChatLine {
  text: React.ReactNode;
  side: 'left' | 'right';
  tone: 'rust' | 'white' | 'pale';
  tag?: string;
}

/**
 * Lines arrive one at a time, each announced by a typing bubble on its own
 * side, the oldest scrolling off the top; after the last it holds, clears and
 * starts again.
 */
export function ChatLoop({
  lines,
  visible = 3,
  stepMs = 1500,
  typingMs = 650,
  holdMs = 2600,
}: {
  lines: ChatLine[];
  visible?: number;
  stepMs?: number;
  typingMs?: number;
  holdMs?: number;
}) {
  const [ref, on] = useOnScreen<HTMLDivElement>();
  const [shown, setShown] = useState(0);
  const [typing, setTyping] = useState<ChatLine['side'] | null>(null);

  useEffect(() => {
    if (!on) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));
    if (prefersStill()) {
      at(0, () => setShown(lines.length));
      return () => timers.forEach(clearTimeout);
    }
    const run = () => {
      at(0, () => {
        setShown(0);
        setTyping(null);
      });
      let t = 350;
      lines.forEach((line, i) => {
        at(t, () => setTyping(line.side));
        at(t + typingMs, () => {
          setTyping(null);
          setShown(i + 1);
        });
        t += stepMs;
      });
      at(t + holdMs, run);
    };
    run();
    return () => timers.forEach(clearTimeout);
  }, [on, lines, stepMs, typingMs, holdMs]);

  const first = Math.max(0, shown - visible + (typing ? 1 : 0));
  return (
    <div ref={ref} style={{ minHeight: 148, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 8 }}>
      {lines.slice(first, shown).map((l, i) => (
        <div key={first + i} className="hp-bubble-in" style={{ display: 'flex', alignItems: 'center', gap: 8, flexDirection: l.side === 'right' ? 'row-reverse' : 'row' }}>
          <p className={`hp-chat hp-chat-${l.tone}`}>{l.text}</p>
          {l.tag ? <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 500 }}>{l.tag}</span> : null}
        </div>
      ))}
      {typing ? (
        <div className="hp-bubble-in" style={{ display: 'flex', justifyContent: typing === 'right' ? 'flex-end' : 'flex-start' }} aria-hidden>
          <span className="hp-chat hp-chat-white vc-thinking" style={{ display: 'inline-flex', gap: 4, padding: '10px 12px' }}>
            <span />
            <span />
            <span />
          </span>
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------ ToolCallDemo */

const CODE: { t: string; c?: string }[] = [
  { t: 'update_lead_requirements', c: '#E8A07A' },
  { t: '\n{ configurations: [' },
  { t: '"3BHK"', c: '#C9D9A8' },
  { t: '],\n  budgetMaxInr: ' },
  { t: '12500000', c: '#C9D9A8' },
  { t: ',\n  preferredLocations: [' },
  { t: '"Koregaon Park"', c: '#C9D9A8' },
  { t: '] }' },
];
const CODE_LEN = CODE.reduce((n, s) => n + s.t.length, 0);
const CODE_STARTS = CODE.map((_, i) => CODE.slice(0, i).reduce((n, s) => n + s.t.length, 0));
const FIELDS = [
  ['Configuration', '3BHK'],
  ['Budget', 'Up to ₹1.25 Cr'],
  ['Location', 'Koregaon Park'],
] as const;

/** Elena's tool call types itself out, then each field lands in the lead with a flash. */
export function ToolCallDemo() {
  const [ref, on] = useOnScreen<HTMLDivElement>();
  const [chars, setChars] = useState(0);
  const [filled, setFilled] = useState(0);

  useEffect(() => {
    if (!on) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let iv: ReturnType<typeof setInterval> | undefined;
    if (prefersStill()) {
      timers.push(
        setTimeout(() => {
          setChars(CODE_LEN);
          setFilled(FIELDS.length);
        }, 0),
      );
      return () => timers.forEach(clearTimeout);
    }
    const run = () => {
      let n = 0;
      setChars(0);
      setFilled(0);
      iv = setInterval(() => {
        n = Math.min(CODE_LEN, n + 2);
        setChars(n);
        if (n < CODE_LEN) return;
        clearInterval(iv);
        FIELDS.forEach((_, i) => timers.push(setTimeout(() => setFilled(i + 1), 350 + i * 420)));
        timers.push(setTimeout(run, 350 + FIELDS.length * 420 + 2600));
      }, 38);
    };
    timers.push(setTimeout(run, 300));
    return () => {
      timers.forEach(clearTimeout);
      if (iv) clearInterval(iv);
    };
  }, [on]);

  return (
    <div ref={ref}>
      <div className="vc-mono" style={{ minHeight: 96, background: 'var(--bg-dark)', color: '#E9E2D8', padding: 14, borderRadius: 14, fontSize: 10.5, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
        {CODE.map((s, i) => {
          const take = Math.max(0, Math.min(s.t.length, chars - CODE_STARTS[i]));
          return take ? (
            <span key={i} style={s.c ? { color: s.c } : undefined}>
              {s.t.slice(0, take)}
            </span>
          ) : null;
        })}
        <span className="hp-caret" aria-hidden />
      </div>
      <dl style={{ marginTop: 8, background: 'var(--white)', fontSize: 11, borderRadius: 14, overflow: 'hidden', boxShadow: '0 10px 24px -20px rgba(26,26,24,0.35)' }}>
        {FIELDS.map(([k, v], i) => (
          <div
            key={`${k}-${i < filled}`}
            className={i < filled ? 'vc-field-land' : undefined}
            style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 12px', borderBottom: i < FIELDS.length - 1 ? '1px solid var(--bg-primary)' : 'none' }}
          >
            <dt style={{ color: 'var(--text-muted)' }}>{k}</dt>
            <dd style={{ fontWeight: 500, color: i < filled ? 'var(--text-primary)' : 'var(--border)' }}>{i < filled ? v : '—'}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ----------------------------------------------------------- CountUp */

/** Counts up the first time it scrolls into view; the server renders the real number. */
export function CountUp({ value, prefix = '' }: { value: number; prefix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersStill() || value === 0) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.textContent = `${prefix}0`;
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - t0) / 1200);
          el.textContent = `${prefix}${Math.round(value * (1 - Math.pow(1 - p, 3)))}`;
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, prefix]);
  return (
    <span ref={ref}>
      {prefix}
      {value}
    </span>
  );
}

/* ---------------------------------------------------------- Parallax */

/** Slides its child against the scroll by `speed` × its distance from mid-screen. */
export function Parallax({ speed, children }: { speed: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersStill()) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const offset = r.top + r.height / 2 - window.innerHeight / 2;
      el.style.transform = `translate3d(0, ${(-offset * speed).toFixed(1)}px, 0)`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [speed]);
  return (
    <div ref={ref} style={{ willChange: 'transform' }}>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------ pieces */

/** Bars that keep moving. */
export function LiveWave({ bars = 30, height = 24, color = 'var(--text-accent)', soft = '#D9B8A3' }: { bars?: number; height?: number; color?: string; soft?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 3, height }} aria-hidden>
      {Array.from({ length: bars }, (_, i) => (
        <span
          key={i}
          className="hp-eq"
          style={{ width: 3, height: Math.min(height, 6 + ((i * 7) % (height - 4))), background: i % 3 ? soft : color, animationDelay: `${(i % 6) * 0.12}s` }}
        />
      ))}
    </div>
  );
}

/** Initials in a circle — callers in ink-on-cream, Elena in rust. */
export function Avatar({ name, size = 32, elena, ring }: { name?: string; size?: number; elena?: boolean; ring?: boolean }) {
  const initials = elena ? 'E' : (name ?? '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <span
      className={elena ? 'vc-avatar elena' : 'vc-avatar caller'}
      style={{ width: size, height: size, flexShrink: 0, fontSize: Math.round(size * 0.36), boxShadow: ring ? '0 0 0 4px var(--white)' : undefined, fontFamily: elena ? 'var(--font-serif)' : 'var(--font-sans)', fontWeight: 500 }}
    >
      {initials}
    </span>
  );
}
