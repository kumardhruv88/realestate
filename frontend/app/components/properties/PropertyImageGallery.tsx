'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, X, Maximize, Rotate3D } from 'lucide-react';

interface Props {
  images: string[];
  title: string;
  onOpenTour?: () => void;
}

export default function PropertyImageGallery({ images, title, onOpenTour }: Props) {
  const [current, setCurrent] = useState(0);
  const [lightbox, setLightbox] = useState(false);

  const prev = () => setCurrent((c) => (c === 0 ? images.length - 1 : c - 1));
  const next = () => setCurrent((c) => (c === images.length - 1 ? 0 : c + 1));

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!lightbox) return;
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
      if (e.key === 'Escape') setLightbox(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightbox]);

  const displayedThumbs = images.slice(0, 8);
  const remainingCount = images.length - 8;

  const ThumbStrip = ({ isLightbox = false }: { isLightbox?: boolean }) => (
    <div style={{ display: 'flex', gap: '8px', marginTop: '8px', overflowX: 'auto', scrollbarWidth: 'none' }}>
      {displayedThumbs.map((img, i) => {
        const isLastAndMore = i === 7 && remainingCount > 0;
        const isActive = i === current;
        return (
          <div
            key={i}
            onClick={() => {
              if (isLastAndMore && !isLightbox) setLightbox(true);
              else setCurrent(i);
            }}
            style={{
              position: 'relative',
              flexShrink: 0, width: '80px', height: '60px', overflow: 'hidden', cursor: 'pointer',
              border: isActive 
                ? `2px solid ${isLightbox ? 'var(--white)' : 'var(--text-accent)'}` 
                : '2px solid transparent',
              transition: 'border-color 0.2s',
            }}
            onMouseEnter={(e) => {
              if (!isActive) e.currentTarget.style.borderColor = isLightbox ? 'rgba(255,255,255,0.5)' : 'var(--text-primary)';
            }}
            onMouseLeave={(e) => {
              if (!isActive) e.currentTarget.style.borderColor = 'transparent';
            }}
          >
            <img src={img} alt={`thumb ${i + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            {isLastAndMore && (
              <div style={{
                position: 'absolute', inset: 0, backgroundColor: 'rgba(26,26,24,0.7)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'var(--white)', fontFamily: 'var(--font-sans)', fontSize: '0.8rem', fontWeight: 500,
              }}>
                +{remainingCount} more
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <>
      <div style={{ position: 'relative' }}>
        {/* Main Hero Image */}
        <div style={{ position: 'relative', height: '500px', border: '1px solid var(--border)' }}>
          <AnimatePresence mode="wait">
            <motion.img
              key={current}
              src={images[current]}
              alt={`${title} — image ${current + 1}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </AnimatePresence>

          {/* Controls Overlay */}
          <div style={{
            position: 'absolute', bottom: '16px', left: '16px', right: '16px',
            display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end',
          }}>
            {/* Image Counter */}
            <div style={{
              backgroundColor: 'var(--bg-dark)', padding: '6px 12px',
              fontFamily: 'var(--font-sans)', fontSize: '0.75rem', color: 'var(--white)',
            }}>
              {current + 1} / {images.length}
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={(e) => { e.stopPropagation(); onOpenTour?.(); }}
                style={{
                  backgroundColor: 'var(--text-accent)', color: 'var(--white)', border: 'none',
                  padding: '8px 16px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px',
                  fontFamily: 'var(--font-sans)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.1em',
                }}
              >
                <Rotate3D size={16} /> 3D Virtual Tour
              </button>
              <button
                onClick={() => setLightbox(true)}
                style={{
                  backgroundColor: 'var(--bg-dark)', color: 'var(--white)', border: 'none',
                  padding: '8px 16px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px',
                  fontFamily: 'var(--font-sans)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.1em',
                }}
              >
                <Maximize size={16} /> Fullscreen
              </button>
            </div>
          </div>
        </div>

        {/* Thumbnail Strip */}
        <ThumbStrip />
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed', inset: 0, zIndex: 999,
              backgroundColor: 'rgba(26,26,24,0.97)',
              display: 'flex', flexDirection: 'column',
              padding: '24px',
            }}
          >
            {/* Top right close */}
            <button
              onClick={() => setLightbox(false)}
              style={{
                position: 'absolute', top: '24px', right: '24px', zIndex: 1000,
                background: 'none', border: 'none', color: 'var(--white)', cursor: 'pointer',
              }}
            >
              <X size={32} />
            </button>

            {/* Main image container */}
            <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <button onClick={(e) => { e.stopPropagation(); prev(); }} style={arrowStyle('left')}>
                <ChevronLeft size={48} />
              </button>
              <img
                src={images[current]}
                alt={title}
                style={{ maxHeight: '85vh', maxWidth: '85vw', objectFit: 'contain' }}
              />
              <button onClick={(e) => { e.stopPropagation(); next(); }} style={arrowStyle('right')}>
                <ChevronRight size={48} />
              </button>
            </div>

            {/* Lightbox thumbnails */}
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '16px' }}>
              <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', scrollbarWidth: 'none' }}>
                {images.map((img, i) => (
                  <div
                    key={i}
                    onClick={() => setCurrent(i)}
                    style={{
                      flexShrink: 0, width: '80px', height: '60px', overflow: 'hidden', cursor: 'pointer',
                      border: i === current ? '2px solid var(--white)' : '2px solid transparent',
                    }}
                  >
                    <img src={img} alt={`thumb ${i + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function arrowStyle(side: 'left' | 'right'): React.CSSProperties {
  return {
    position: 'absolute', [side]: '24px', top: '50%', transform: 'translateY(-50%)',
    background: 'none', color: 'var(--white)',
    border: 'none', cursor: 'pointer', opacity: 0.7,
  };
}
