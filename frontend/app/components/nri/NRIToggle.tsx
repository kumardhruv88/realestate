'use client';

import { useState } from 'react';
import { Globe, ChevronDown } from 'lucide-react';
import { RATES } from '../../context/NRIContext';
import { useNRI } from '../../context/NRIContext';
import { motion, AnimatePresence } from 'framer-motion';

export default function NRIToggle() {
  const { isNRIMode, toggleNRIMode, currency, setCurrency, exchangeRate } = useNRI();
  const [showDropdown, setShowDropdown] = useState(false);

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
      {/* Currency rate + picker */}
      {isNRIMode && (
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setShowDropdown(d => !d)}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontFamily: 'var(--font-sans)', fontSize: '0.65rem', color: 'var(--text-muted)', background: 'transparent', border: '1px solid var(--border)', padding: '4px 10px', cursor: 'pointer', whiteSpace: 'nowrap' }}
          >
            1 {currency} = ₹{exchangeRate.toFixed(2)} <ChevronDown size={10} />
          </button>
          <AnimatePresence>
            {showDropdown && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                style={{ position: 'absolute', top: '110%', left: 0, backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', minWidth: '160px', zIndex: 200 }}
              >
                {Object.entries(RATES).map(([code, rate]) => (
                  <button
                    key={code}
                    onClick={() => { setCurrency(code); setShowDropdown(false); }}
                    style={{ display: 'flex', justifyContent: 'space-between', width: '100%', padding: '8px 12px', background: code === currency ? 'rgba(181,72,26,0.08)' : 'transparent', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: code === currency ? 'var(--text-accent)' : 'var(--text-primary)' }}
                  >
                    <span>{code}</span>
                    <span style={{ color: 'var(--text-muted)' }}>₹{rate}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Toggle pill */}
      <button
        onClick={toggleNRIMode}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem',
          fontFamily: 'var(--font-sans)',
          fontSize: '0.62rem',
          fontWeight: 600,
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          padding: '5px 12px',
          borderRadius: '20px',
          border: `1px solid ${isNRIMode ? 'var(--text-accent)' : 'var(--border)'}`,
          backgroundColor: isNRIMode ? 'var(--text-accent)' : 'transparent',
          color: isNRIMode ? 'var(--white)' : 'var(--text-muted)',
          cursor: 'pointer',
          transition: 'all 0.25s ease',
          whiteSpace: 'nowrap',
        }}
      >
        <Globe size={11} />
        {isNRIMode ? 'NRI Mode ON' : 'NRI Mode'}
      </button>
    </div>
  );
}
