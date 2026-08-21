'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';

const GROUPS = [
  {
    id: 'city',
    label: 'City',
    options: ['All Cities', 'Delhi NCR', 'Mumbai', 'Bangalore', 'Pune', 'Hyderabad', 'Chennai', 'Kolkata'],
  },
  {
    id: 'type',
    label: 'Type',
    options: ['All', '1BHK', '2BHK', '3BHK', '4BHK+', 'Villa', 'Plot', 'Commercial', 'PG'],
  },
  {
    id: 'budget',
    label: 'Budget',
    options: ['Any', 'Under ₹30L', '₹30–60L', '₹60L–1Cr', '₹1–2Cr', '₹2Cr+'],
  },
  {
    id: 'status',
    label: 'Status',
    options: ['All', 'Ready to Move', 'Under Construction', 'New Launch'],
  },
  {
    id: 'sort',
    label: 'Sort',
    options: ['Price ↑', 'Price ↓', 'Newest', 'Most Popular', 'Area ↑'],
  },
];

interface Props {
  filters?: Record<string, any>;
  onFilter?: (key: string, value: string | number) => void;
  total?: number;
  onFiltersChange?: (filters: Record<string, string>) => void;
}

export default function FilterBar({ filters, onFilter, total, onFiltersChange }: Props) {
  const [search, setSearch] = useState(filters?.query || '');
  const [isFocused, setIsFocused] = useState(false);
  const [active, setActive] = useState<Record<string, string>>({
    source: filters?.source || 'All',
    city: filters?.city || 'All Cities',
    type: filters?.type || 'All',
    budget: filters?.budget || 'Any',
    status: filters?.status || 'All',
    sort: filters?.sort || 'Newest',
  });

  const setFilter = (groupId: string, value: string) => {
    const updated = { ...active, [groupId]: value };
    setActive(updated);
    if (onFilter) {
      onFilter(groupId, value);
    }
    onFiltersChange?.(updated);
  };

  const chipStyle = (isActive: boolean): React.CSSProperties => ({
    fontFamily: 'var(--font-sans)',
    fontSize: '0.72rem',
    fontWeight: 500,
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    padding: '6px 14px',
    border: `1px solid ${isActive ? 'var(--text-accent)' : 'var(--border)'}`,
    backgroundColor: isActive ? 'var(--text-accent)' : 'transparent',
    color: isActive ? 'var(--white)' : 'var(--text-muted)',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    borderRadius: '0',
    transition: 'all 0.15s ease',
  });

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-primary)',
        borderBottom: '1px solid var(--border)',
        position: 'sticky',
        top: '64px', // Navbar height
        zIndex: 40,
        padding: '16px 0',
      }}
    >
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 2rem' }}>
        
        {/* Row 1: Search */}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '16px', marginBottom: '16px' }}>
          <div style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            borderBottom: `1px solid ${isFocused ? 'var(--text-accent)' : 'var(--border)'}`,
            paddingBottom: '8px',
            transition: 'border-color 0.2s ease',
          }}>
            <Search size={18} style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search by city, area, project name, builder..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                if (onFilter) onFilter('query', e.target.value);
              }}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              style={{
                flex: 1,
                fontFamily: 'var(--font-sans)',
                fontSize: '1rem',
                color: 'var(--text-primary)',
                backgroundColor: 'transparent',
                border: 'none',
                outline: 'none',
              }}
            />
          </div>
          <button style={{
            backgroundColor: 'var(--text-accent)',
            color: 'var(--white)',
            fontFamily: 'var(--font-sans)',
            fontSize: '0.75rem',
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            padding: '8px 20px',
            border: 'none',
            borderRadius: '0',
            cursor: 'pointer',
          }}>
            Search
          </button>
        </div>

        {/* Row 2: Filter chips */}
        <div style={{ position: 'relative' }}>
          <div style={{
            display: 'flex',
            overflowX: 'auto',
            scrollbarWidth: 'none',
            gap: '16px',
            alignItems: 'center',
            paddingRight: '60px', /* Add padding for fade area */
          }}>
            {GROUPS.map((group, groupIndex) => (
              <div key={group.id} style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                {/* Vertical divider before group (except first) */}
                {groupIndex > 0 && <div style={{ width: '1px', height: '24px', backgroundColor: 'var(--border)' }} />}
              
              <div style={{ display: 'flex', gap: '8px' }}>
                {group.options.map((opt) => {
                  const isActive = active[group.id] === opt;
                  return (
                    <button
                      key={opt}
                      style={chipStyle(isActive)}
                      onClick={() => setFilter(group.id, opt)}
                      onMouseEnter={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.borderColor = 'var(--text-primary)';
                          e.currentTarget.style.color = 'var(--text-primary)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.borderColor = 'var(--border)';
                          e.currentTarget.style.color = 'var(--text-muted)';
                        }
                      }}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              </div>
            ))}
          </div>
          {/* Fade gradient */}
          <div style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            width: '60px',
            background: 'linear-gradient(to right, rgba(242, 237, 230, 0), var(--bg-primary))',
            pointerEvents: 'none',
          }} />
        </div>
        
      </div>
    </div>
  );
}
