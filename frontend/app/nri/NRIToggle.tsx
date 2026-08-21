'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Globe, ChevronDown } from 'lucide-react';
import { useNRI, RATES } from '../context/NRIContext';

const CURRENCY_FLAGS: Record<string, string> = {
  USD: '🇺🇸', GBP: '🇬🇧', AED: '🇦🇪', CAD: '🇨🇦', AUD: '🇦🇺', SGD: '🇸🇬',
};

export default function NRIToggle() {
  const { isNRIMode, toggleNRIMode, currency, setCurrency } = useNRI();
  const [open, setOpen] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  return (
    <div ref={dropRef} style={{ position: 'relative' }}>
      {/* Main toggle button */}
      <button
        onClick={isNRIMode ? () => setOpen(v => !v) : () => { toggleNRIMode(); }}
        style={{
          display: 'flex', alignItems: 'center', gap: '6px',
          fontFamily: 'var(--font-sans)', fontSize: '0.62rem', fontWeight: 700,
          letterSpacing: '0.12em', textTransform: 'uppercase', border: 'none',
          padding: '6px 12px', cursor: 'pointer', transition: 'all 0.2s ease',
          backgroundColor: isNRIMode ? 'var(--text-accent)' : 'transparent',
          color: isNRIMode ? '#fff' : 'var(--text-muted)',
          outline: isNRIMode ? 'none' : '1px solid var(--border)',
        }}
        title={isNRIMode ? 'NRI Mode Active — click to change currency or disable' : 'Enable NRI Mode for USD/GBP pricing'}
      >
        <Globe size={11} />
        {isNRIMode ? `NRI · ${CURRENCY_FLAGS[currency]} ${currency}` : 'NRI Mode'}
        {isNRIMode && <ChevronDown size={10} />}
      </button>

      {/* Dropdown: currency picker + disable */}
      <AnimatePresence>
        {isNRIMode && open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            style={{
              position: 'absolute', top: 'calc(100% + 8px)', right: 0,
              backgroundColor: 'var(--white)', border: '1px solid var(--border)',
              boxShadow: '0 8px 32px rgba(0,0,0,0.12)', zIndex: 300, minWidth: '160px',
            }}
          >
            <div style={{ padding: '8px 0' }}>
              <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.58rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', padding: '4px 14px 8px', fontWeight: 600 }}>
                Show prices in
              </div>
              {Object.keys(RATES).map(cur => (
                <button
                  key={cur}
                  onClick={() => { setCurrency(cur); setOpen(false); }}
                  style={{
                    width: '100%', textAlign: 'left', padding: '8px 14px',
                    background: cur === currency ? 'rgba(181,72,26,0.07)' : 'transparent',
                    border: 'none', cursor: 'pointer',
                    fontFamily: 'var(--font-sans)', fontSize: '0.8rem',
                    color: cur === currency ? 'var(--text-accent)' : 'var(--text-primary)',
                    fontWeight: cur === currency ? 700 : 400,
                    display: 'flex', alignItems: 'center', gap: '8px',
                  }}
                >
                  {CURRENCY_FLAGS[cur]} {cur}
                </button>
              ))}
              <div style={{ height: '1px', backgroundColor: 'var(--border)', margin: '8px 0' }} />
              <button
                onClick={() => { toggleNRIMode(); setOpen(false); }}
                style={{ width: '100%', textAlign: 'left', padding: '8px 14px', background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: '0.78rem', color: 'var(--text-muted)' }}
              >
                Disable NRI Mode
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
