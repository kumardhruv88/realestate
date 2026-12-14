'use client';

import { useEffect, useRef, type RefObject } from 'react';

/**
 * Live call waveform. Reads mic/agent levels from a ref every animation frame,
 * so 60 updates a second never re-render React. Elena's voice is drawn in the
 * rust accent, the caller's in ink.
 */
export default function Waveform({
  levelsRef,
  active,
  height = 44,
}: {
  levelsRef: RefObject<{ mic: number; agent: number }>;
  active: boolean;
  height?: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    const css = getComputedStyle(document.documentElement);
    const accent = css.getPropertyValue('--text-accent').trim() || '#B5481A';
    const ink = css.getPropertyValue('--text-primary').trim() || '#1A1A18';
    const hair = css.getPropertyValue('--border').trim() || '#D9D2C8';

    const BARS = 64;
    const history = new Array(BARS).fill(0).map(() => ({ v: 0, who: 'none' as 'agent' | 'mic' | 'none' }));
    let raf = 0;
    let frame = 0;

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (el.width !== w * dpr) {
        el.width = w * dpr;
        el.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Sample every other frame so the line scrolls at a readable speed.
      if (++frame % 2 === 0) {
        const { mic, agent } = levelsRef.current ?? { mic: 0, agent: 0 };
        const a = Math.min(1, agent * 6);
        const m = Math.min(1, mic * 8);
        history.shift();
        history.push(a >= m ? { v: a, who: a > 0.02 ? 'agent' : 'none' } : { v: m, who: m > 0.02 ? 'mic' : 'none' });
      }

      ctx.clearRect(0, 0, w, h);
      const gap = w / BARS;
      const bw = Math.max(1.5, gap * 0.45);
      history.forEach((b, i) => {
        const bh = Math.max(2, b.v * (h - 4));
        ctx.fillStyle = !active || b.who === 'none' ? hair : b.who === 'agent' ? accent : ink;
        ctx.fillRect(i * gap + (gap - bw) / 2, (h - bh) / 2, bw, bh);
      });
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [levelsRef, active]);

  return <canvas ref={canvas} style={{ width: '100%', height, display: 'block' }} aria-hidden />;
}
