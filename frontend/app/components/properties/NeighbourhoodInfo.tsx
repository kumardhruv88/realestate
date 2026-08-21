'use client';

import { MapPin, Train, ShoppingBag, Stethoscope, GraduationCap, Plane, Trees } from 'lucide-react';
import type { NearbyPlace } from '../../lib/types';

interface Props {
  places: NearbyPlace[];
}

const getIcon = (icon: NearbyPlace['icon']) => {
  switch (icon) {
    case 'metro':    return <Train size={16} />;
    case 'mall':     return <ShoppingBag size={16} />;
    case 'hospital': return <Stethoscope size={16} />;
    case 'school':   return <GraduationCap size={16} />;
    case 'airport':  return <Plane size={16} />;
    case 'park':     return <Trees size={16} />;
    default:         return <MapPin size={16} />;
  }
};

const ICON_LABEL: Record<NearbyPlace['icon'], string> = {
  metro: 'Metro Station',
  mall: 'Mall / Market',
  hospital: 'Hospital',
  school: 'School',
  airport: 'Airport',
  park: 'Park / Green Space',
};

export default function NeighbourhoodInfo({ places }: Props) {
  return (
    <div style={{
      border: '1px solid var(--border)',
      padding: '32px',
      backgroundColor: 'transparent',
    }}>
      <div style={{
        fontFamily: 'var(--font-sans)', fontSize: '0.75rem',
        textTransform: 'uppercase', letterSpacing: '0.12em',
        color: 'var(--text-muted)', marginBottom: '24px'
      }}>
        § NEIGHBOURHOOD
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {places.map((place, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            paddingBottom: '16px', borderBottom: i === places.length - 1 ? 'none' : '1px solid var(--border)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--text-primary)' }}>
              <div style={{ color: 'var(--text-accent)' }}>
                {getIcon(place.icon)}
              </div>
              <div>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.9rem' }}>
                  {place.name}
                </div>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: '2px' }}>
                  {ICON_LABEL[place.icon]}
                </div>
              </div>
            </div>
            <div style={{
              fontFamily: 'var(--font-sans)', fontSize: '0.75rem',
              color: 'var(--text-muted)', fontStyle: 'italic', flexShrink: 0,
            }}>
              {place.distance}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
