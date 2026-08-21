'use client';

import type { KnowledgeArticle } from '../../lib/types';
import { ArrowRight, Clock } from 'lucide-react';

interface KnowledgeCardProps {
  article: KnowledgeArticle;
  onClick?: () => void;
}

const CATEGORY_LABELS: Record<KnowledgeArticle['category'], string> = {
  'buying-guide': 'BUYING GUIDE',
  'legal-rera': 'LEGAL & RERA',
  'home-loans': 'HOME LOANS',
  'nri-buying': 'NRI BUYING',
  'glossary': 'GLOSSARY',
  'city-guides': 'CITY GUIDE',
};

export default function KnowledgeCard({ article, onClick }: KnowledgeCardProps) {
  return (
    <div
      onClick={onClick}
      style={{ border: '1px solid var(--border)', padding: '1.5rem', cursor: 'pointer', transition: 'border-color 0.2s ease', backgroundColor: 'var(--white)' }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--text-accent)')}
      onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}
    >
      <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.6rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-accent)', marginBottom: '0.75rem' }}>
        {CATEGORY_LABELS[article.category]}
      </div>
      <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.05rem', color: 'var(--text-primary)', marginBottom: '0.75rem', lineHeight: 1.4 }}>
        {article.title}
      </h3>
      <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '1.25rem', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
        {article.preview}
      </p>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontFamily: 'var(--font-sans)', fontSize: '0.65rem', color: 'var(--text-muted)' }}>
          <Clock size={11} /> {article.readTimeMin} min read
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-accent)' }}>
          Read <ArrowRight size={12} />
        </div>
      </div>
    </div>
  );
}
