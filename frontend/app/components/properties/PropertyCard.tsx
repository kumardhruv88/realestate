'use client';

import { useState, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Heart, Plus, Check } from 'lucide-react';
import type { Property } from '../../lib/types';
import { useNRI } from '../../context/NRIContext';
import { useCompare } from '../../context/CompareContext';

interface PropertyCardProps {
  property: Property;
  viewMode?: 'grid' | 'list';
  index?: number;
}

export default function PropertyCard({ property, viewMode = 'grid', index = 0 }: PropertyCardProps) {
  const [hovered, setHovered] = useState(false);
  const [saved, setSaved] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const cardRef = useRef<HTMLDivElement>(null);
  const { isNRIMode, formatDualPrice } = useNRI();
  const { addToCompare, removeFromCompare, isInCompare, canAdd } = useCompare();

  const inCompare = isInCompare(property.id);
  const { primary: priceLabel, secondary: nriPrice } = formatDualPrice(property.price, property.priceLabel);

  const showBadge = property.status === 'New Launch' || property.status === 'Ready to Move';
  const badgeBg = property.status === 'New Launch' ? 'var(--text-accent)' : 'var(--bg-dark)';

  // 3D tilt on mousemove
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = (e.clientX - cx) / (rect.width / 2);
    const dy = (e.clientY - cy) / (rect.height / 2);
    setTilt({ x: -dy * 6, y: dx * 6 });
  }, []);

  const handleMouseLeave = useCallback(() => {
    setHovered(false);
    setTilt({ x: 0, y: 0 });
  }, []);

  const handleCompare = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (inCompare) removeFromCompare(property.id);
    else if (canAdd) addToCompare(property);
  }, [inCompare, canAdd, addToCompare, removeFromCompare, property]);

  const tiltStyle = {
    transform: hovered
      ? `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale(1.02)`
      : 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)',
    transition: hovered ? 'transform 0.08s ease' : 'transform 0.4s ease',
  };

  if (viewMode === 'list') {
    return (
      <motion.div
        ref={cardRef}
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, delay: index * 0.08, ease: 'easeOut' }}
        style={{
          border: '1px solid var(--border)',
          backgroundColor: 'transparent',
          cursor: 'pointer',
          borderColor: hovered ? 'var(--text-accent)' : 'var(--border)',
          ...tiltStyle,
        }}
        onMouseEnter={() => setHovered(true)}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <Link href={`/property/${property.id}`} style={{ textDecoration: 'none', display: 'flex', flexDirection: 'row' }}>
          <div style={{ position: 'relative', width: '280px', overflow: 'hidden', flexShrink: 0 }}>
            <img
              src={property.image}
              alt={property.title}
              style={{ width: '100%', height: '100%', objectFit: 'cover', transform: hovered ? 'scale(1.04) translateZ(20px)' : 'scale(1)', transition: 'transform 0.4s ease' }}
            />
            {showBadge && (
              <div style={{ position: 'absolute', top: '12px', left: '12px', backgroundColor: badgeBg, color: 'var(--white)', fontFamily: 'var(--font-sans)', fontSize: '0.6rem', textTransform: 'uppercase', letterSpacing: '0.12em', padding: '4px 10px' }}>
                {property.status}
              </div>
            )}

            {/* NRI badge */}
            {isNRIMode && property.nriEligible !== false && (
              <div style={{ position: 'absolute', top: '12px', right: '12px', backgroundColor: '#1a6b8a', color: '#fff', fontFamily: 'var(--font-sans)', fontSize: '0.55rem', letterSpacing: '0.1em', textTransform: 'uppercase', padding: '3px 8px' }}>NRI ELIGIBLE</div>
            )}
            <button onClick={(e) => { e.preventDefault(); setSaved(!saved); }} style={{ position: 'absolute', bottom: '12px', right: '12px', width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'rgba(255,255,255,0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', cursor: 'pointer' }}>
              <Heart size={16} color={saved ? 'var(--text-accent)' : 'var(--text-muted)'} fill={saved ? 'var(--text-accent)' : 'none'} />
            </button>
          </div>
          <div style={{ flex: 1, padding: '20px 24px', display: 'flex', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--text-muted)' }}>◆ {property.city} · {property.location}</div>
                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.15rem', color: 'var(--text-primary)', marginTop: '4px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{property.title}</h3>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '12px', display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <span>{property.area.toLocaleString('en-IN')} sq.ft</span><span>·</span><span>{property.bhk} BHK</span><span>·</span><span>{property.type}</span>
                </div>
              </div>
              <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.7rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>By {property.builder}</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'flex-end', borderLeft: '1px solid var(--border)', paddingLeft: '24px' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.35rem', color: 'var(--text-accent)', fontWeight: 'bold' }}>{priceLabel}</div>
                {isNRIMode && nriPrice && <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>{nriPrice}</div>}
              </div>
              <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--text-accent)', textTransform: 'uppercase', letterSpacing: '0.08em', textDecoration: hovered ? 'underline' : 'none' }}>View Details →</div>
            </div>
          </div>
        </Link>
      </motion.div>
    );
  }

  // Grid view
  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.08, ease: 'easeOut' }}
      style={{
        border: '1px solid var(--border)',
        backgroundColor: 'transparent',
        cursor: 'pointer',
        borderColor: hovered ? 'var(--text-accent)' : 'var(--border)',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        ...tiltStyle,
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <Link href={`/property/${property.id}`} style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column', height: '100%' }}>
        {/* Image */}
        <div style={{ position: 'relative', aspectRatio: '4/3', overflow: 'hidden' }}>
          <img
            src={property.image}
            alt={property.title}
            style={{ width: '100%', height: '100%', objectFit: 'cover', transform: hovered ? 'scale(1.04)' : 'scale(1)', transition: 'transform 0.4s ease' }}
          />
          {showBadge && (
            <div style={{ position: 'absolute', top: '12px', left: '12px', backgroundColor: badgeBg, color: 'var(--white)', fontFamily: 'var(--font-sans)', fontSize: '0.6rem', textTransform: 'uppercase', letterSpacing: '0.12em', padding: '4px 10px' }}>
              {property.status}
            </div>
          )}

          {/* NRI Badge */}
          {isNRIMode && property.nriEligible !== false && (
            <div style={{ position: 'absolute', bottom: '12px', left: '12px', backgroundColor: '#1a6b8a', color: '#fff', fontFamily: 'var(--font-sans)', fontSize: '0.55rem', letterSpacing: '0.1em', textTransform: 'uppercase', padding: '3px 8px' }}>NRI ELIGIBLE</div>
          )}
          {/* RERA Badge */}
          {property.rera && (
            <div style={{ position: 'absolute', bottom: isNRIMode ? '36px' : '12px', left: '12px', backgroundColor: '#1b5e20', color: '#fff', fontFamily: 'var(--font-sans)', fontSize: '0.55rem', letterSpacing: '0.1em', textTransform: 'uppercase', padding: '3px 8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Check size={10} /> RERA VERIFIED
            </div>
          )}
          {/* Compare button — appears on hover */}
          {hovered && (
            <button
              onClick={handleCompare}
              style={{
                position: 'absolute', bottom: '12px', right: '12px',
                display: 'flex', alignItems: 'center', gap: '4px',
                fontFamily: 'var(--font-sans)', fontSize: '0.62rem', fontWeight: 700,
                letterSpacing: '0.08em', textTransform: 'uppercase',
                backgroundColor: inCompare ? 'var(--text-accent)' : 'rgba(255,255,255,0.92)',
                color: inCompare ? '#fff' : 'var(--bg-dark)',
                border: 'none', padding: '5px 10px', cursor: !canAdd && !inCompare ? 'not-allowed' : 'pointer',
                opacity: !canAdd && !inCompare ? 0.5 : 1,
              }}
            >
              {inCompare ? <Check size={10} /> : <Plus size={10} />}
              {inCompare ? 'Added' : 'Compare'}
            </button>
          )}
          <button onClick={(e) => { e.preventDefault(); setSaved(!saved); }} style={{ position: 'absolute', top: '12px', right: '12px', width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'rgba(255,255,255,0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', cursor: 'pointer', zIndex: 2 }}>
            <Heart size={16} color={saved ? 'var(--text-accent)' : 'var(--text-muted)'} fill={saved ? 'var(--text-accent)' : 'none'} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '16px', flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--text-muted)' }}>◆ {property.city} · {property.location}</div>
          <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.15rem', color: 'var(--text-primary)', marginTop: '4px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', textOverflow: 'ellipsis' }}>{property.title}</h3>

          {/* Price — dual when NRI mode */}
          <div style={{ marginTop: '8px' }}>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.35rem', color: 'var(--text-accent)', fontWeight: 'bold' }}>{priceLabel}</div>
            {isNRIMode && nriPrice && (
              <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>{nriPrice}</div>
            )}
          </div>

          <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '8px', display: 'flex', gap: '12px', alignItems: 'center' }}>
            <span>{property.area.toLocaleString('en-IN')} sq.ft</span><span>·</span><span>{property.bhk} BHK</span><span>·</span><span>{property.type}</span>
          </div>

          <div style={{ flex: 1 }} />
          <div style={{ height: '1px', backgroundColor: 'var(--border)', margin: '12px 0' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.7rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>{property.builder}</div>
            <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--text-accent)', textTransform: 'uppercase', letterSpacing: '0.08em', textDecoration: hovered ? 'underline' : 'none' }}>View Details →</div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
