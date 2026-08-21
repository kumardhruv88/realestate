'use client';

import { useState } from 'react';
import { LayoutGrid, List as ListIcon } from 'lucide-react';
import PropertyCard from './PropertyCard';
import type { Property } from '../../lib/types';

interface Props {
  properties: Property[];
}

export default function PropertyGrid({ properties }: Props) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [page, setPage] = useState(1);
  const PER_PAGE = 9;
  const totalPages = Math.ceil(properties.length / PER_PAGE);
  const displayed = properties.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const iconBtnStyle = (active: boolean): React.CSSProperties => ({
    backgroundColor: 'transparent',
    color: active ? 'var(--text-accent)' : 'var(--text-muted)',
    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
    padding: '8px', border: 'none', borderRadius: '0',
  });

  const pageBtnStyle = (active: boolean): React.CSSProperties => ({
    backgroundColor: 'transparent',
    color: active ? 'var(--text-accent)' : 'var(--text-muted)',
    border: 'none',
    borderBottom: active ? '1px solid var(--text-accent)' : '1px solid transparent',
    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontFamily: 'var(--font-sans)', fontSize: '0.78rem', padding: '4px 8px', borderRadius: '0',
    transition: 'color 0.2s ease',
  });

  return (
    <div>
      {/* Header row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          Showing <strong style={{ color: 'var(--text-primary)', fontWeight: 'bold' }}>{properties.length}</strong> properties
        </div>
        <div style={{ display: 'flex', border: '1px solid var(--border)', borderRadius: '0' }}>
          <button style={iconBtnStyle(viewMode === 'grid')} onClick={() => setViewMode('grid')} title="Grid view">
            <LayoutGrid size={18} />
          </button>
          <div style={{ width: '1px', backgroundColor: 'var(--border)' }} />
          <button style={iconBtnStyle(viewMode === 'list')} onClick={() => setViewMode('list')} title="List view">
            <ListIcon size={18} />
          </button>
        </div>
      </div>

      {/* Grid / List */}
      <div
        className={viewMode === 'grid' ? 'editorial-grid' : ''}
        style={viewMode === 'list' ? {
          display: 'flex', flexDirection: 'column', gap: '16px',
        } : {}}
      >
        {displayed.map((p, i) => (
          <div
            key={p.id}
            className={viewMode === 'grid' && i === 0 ? 'span-2-cols' : ''}
          >
            <PropertyCard property={p} viewMode={viewMode} index={i} />
          </div>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', marginTop: '64px' }}>
          <button
            style={pageBtnStyle(false)}
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page === 1}
            onMouseEnter={(e) => {
              if (page !== 1) e.currentTarget.style.color = 'var(--text-primary)';
            }}
            onMouseLeave={(e) => {
              if (page !== 1) e.currentTarget.style.color = 'var(--text-muted)';
            }}
          >
            ← Previous
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              style={pageBtnStyle(p === page)}
              onClick={() => setPage(p)}
              onMouseEnter={(e) => {
                if (p !== page) e.currentTarget.style.color = 'var(--text-primary)';
              }}
              onMouseLeave={(e) => {
                if (p !== page) e.currentTarget.style.color = 'var(--text-muted)';
              }}
            >
              {p}
            </button>
          ))}
          <button
            style={pageBtnStyle(false)}
            onClick={() => setPage(Math.min(totalPages, page + 1))}
            disabled={page === totalPages}
            onMouseEnter={(e) => {
              if (page !== totalPages) e.currentTarget.style.color = 'var(--text-primary)';
            }}
            onMouseLeave={(e) => {
              if (page !== totalPages) e.currentTarget.style.color = 'var(--text-muted)';
            }}
          >
            Next →
          </button>
        </div>
      )}

      {viewMode === 'grid' && (
        <style dangerouslySetInnerHTML={{ __html: `
          .editorial-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 24px;
          }
          .span-2-cols {
            grid-column: span 2;
          }
          @media (max-width: 768px) {
            .editorial-grid {
              grid-template-columns: repeat(2, 1fr);
            }
            .span-2-cols {
              grid-column: span 2;
            }
          }
          @media (max-width: 480px) {
            .editorial-grid {
              grid-template-columns: 1fr;
            }
            .span-2-cols {
              grid-column: span 1;
            }
          }
        `}} />
      )}
    </div>
  );
}
