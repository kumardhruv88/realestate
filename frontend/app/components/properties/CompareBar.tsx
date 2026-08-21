'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { useCompare } from '../../context/CompareContext';
import Link from 'next/link';
import Image from 'next/image';

export default function CompareBar() {
  const { compareList, removeFromCompare, clearCompare } = useCompare();

  return (
    <AnimatePresence>
      {compareList.length >= 2 && (
        <motion.div
          initial={{ y: 100 }}
          animate={{ y: 0 }}
          exit={{ y: 100 }}
          transition={{ type: 'spring', damping: 28, stiffness: 280 }}
          style={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            height: 80,
            backgroundColor: 'var(--bg-primary)',
            borderTop: '1px solid var(--border)',
            zIndex: 90,
            display: 'flex',
            alignItems: 'center',
            padding: '0 2rem',
            gap: '1.5rem',
          }}
        >
          {/* Label */}
          <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--text-muted)', letterSpacing: '0.06em', flexShrink: 0 }}>
            Comparing <strong style={{ color: 'var(--text-primary)' }}>{compareList.length}</strong> properties
          </div>

          {/* Thumbnails */}
          <div style={{ display: 'flex', gap: '0.75rem', flex: 1, alignItems: 'center' }}>
            {compareList.map(p => (
              <div key={p.id} style={{ position: 'relative', width: 56, height: 56, flexShrink: 0 }}>
                <img
                  src={p.image}
                  alt={p.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', border: '1px solid var(--border)' }}
                />
                <button
                  onClick={() => removeFromCompare(p.id)}
                  style={{ position: 'absolute', top: -6, right: -6, width: 18, height: 18, borderRadius: '50%', backgroundColor: 'var(--bg-dark)', color: 'var(--white)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 1 }}
                >
                  <X size={10} />
                </button>
              </div>
            ))}
            {/* Empty slots */}
            {Array.from({ length: 3 - compareList.length }).map((_, i) => (
              <div key={i} style={{ width: 56, height: 56, border: '1px dashed var(--border)', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontFamily: 'var(--font-sans)', fontSize: '1.2rem', color: 'var(--border)' }}>+</span>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexShrink: 0 }}>
            <button
              onClick={clearCompare}
              style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', color: 'var(--text-muted)', background: 'transparent', border: 'none', cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: '3px' }}
            >
              Clear all
            </button>
            <Link
              href="/compare"
              style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', backgroundColor: 'var(--text-accent)', color: 'var(--white)', padding: '0.7rem 1.5rem', textDecoration: 'none', transition: 'background-color 0.2s' }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#9a3a13')}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'var(--text-accent)')}
            >
              Compare Now →
            </Link>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
