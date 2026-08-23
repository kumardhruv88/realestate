'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import KnowledgeCard from '../../components/market/KnowledgeCard';
import type { KnowledgeArticle } from '../../lib/types';

const CATEGORIES: { id: KnowledgeArticle['category']; label: string }[] = [
  { id: 'buying-guide', label: 'Buying Guide' },
  { id: 'legal-rera', label: 'Legal & RERA' },
  { id: 'home-loans', label: 'Home Loans' },
  { id: 'nri-buying', label: 'NRI Buying' },
  { id: 'glossary', label: 'Glossary' },
  { id: 'city-guides', label: 'City Guides' },
];

const articles: KnowledgeArticle[] = [
  {
    id: 'ka-001', category: 'buying-guide', title: 'First Home Buyer\'s Complete Checklist',
    preview: 'Everything you need to know before signing your first property agreement â€” from budget planning to possession handover.',
    readTimeMin: 8, content: '',
  },
  {
    id: 'ka-002', category: 'buying-guide', title: 'Ready to Move vs Under Construction: Which is Better?',
    preview: 'A data-driven comparison of costs, risks, and returns for both property types across major Indian cities in 2024.',
    readTimeMin: 6, content: '',
  },
  {
    id: 'ka-003', category: 'buying-guide', title: 'How to Negotiate Property Price Like a Pro',
    preview: 'Proven negotiation tactics used by experienced buyers â€” from timing your offer to leveraging market data.',
    readTimeMin: 5, content: '',
  },
  {
    id: 'ka-004', category: 'legal-rera', title: 'RERA India: Your Rights as a Homebuyer',
    preview: 'The Real Estate Regulation Act 2016 gives buyers powerful protections. Here\'s what you\'re entitled to and how to enforce it.',
    readTimeMin: 10, content: '',
  },
  {
    id: 'ka-005', category: 'legal-rera', title: 'Sale Agreement vs Sale Deed: Key Differences',
    preview: 'Understanding the two most critical legal documents in a property transaction â€” what to check before signing each.',
    readTimeMin: 7, content: '',
  },
  {
    id: 'ka-006', category: 'legal-rera', title: 'How to File a RERA Complaint: Step-by-Step',
    preview: 'If your builder delays possession or violates RERA provisions, here is exactly how to file a complaint and what compensation you can claim.',
    readTimeMin: 9, content: '',
  },
  {
    id: 'ka-007', category: 'home-loans', title: 'Home Loan Eligibility Calculator: What Banks Actually Check',
    preview: 'Beyond CIBIL score â€” the 7 factors banks use to determine your loan eligibility, and how to improve each one before applying.',
    readTimeMin: 8, content: '',
  },
  {
    id: 'ka-008', category: 'home-loans', title: 'SBI vs HDFC vs ICICI: Which Home Loan is Best in 2024?',
    preview: 'A detailed comparison of interest rates, processing fees, prepayment charges, and customer service across India\'s top 3 home loan providers.',
    readTimeMin: 7, content: '',
  },
  {
    id: 'ka-009', category: 'home-loans', title: 'Pradhan Mantri Awas Yojana (PMAY): Are You Eligible?',
    preview: 'Up to â‚¹2.67 lakh subsidy is available for first-time homebuyers. Check eligibility criteria, income slabs, and application process.',
    readTimeMin: 6, content: '',
  },
  {
    id: 'ka-010', category: 'nri-buying', title: 'Can NRIs Buy Property in India? Complete 2024 Guide',
    preview: 'FEMA regulations, eligible property types, documentation requirements, and tax implications for Non-Resident Indians buying Indian real estate.',
    readTimeMin: 12, content: '',
  },
  {
    id: 'ka-011', category: 'nri-buying', title: 'NRI Home Loans: Banks That Offer the Best Rates',
    preview: 'NRI-specific home loan products, currency risk management, and how to remit EMIs without incurring excess forex charges.',
    readTimeMin: 8, content: '',
  },
  {
    id: 'ka-012', category: 'nri-buying', title: 'TDS for NRI Property Buyers: What You Need to Know',
    preview: '20â€“30% TDS applies when purchasing property from an NRI. Here is how to calculate, deduct, and deposit TDS correctly.',
    readTimeMin: 7, content: '',
  },
  {
    id: 'ka-013', category: 'glossary', title: 'Real Estate Glossary: 80 Terms Every Buyer Must Know',
    preview: 'From carpet area to FSI, OC certificate to encumbrance â€” a complete plain-English glossary of Indian real estate terminology.',
    readTimeMin: 15, content: '',
  },
  {
    id: 'ka-014', category: 'glossary', title: 'Carpet Area vs Built-up vs Super Built-up: Finally Explained',
    preview: 'The most misunderstood terms in Indian real estate. How builders inflate area numbers and how to calculate the real usable space.',
    readTimeMin: 5, content: '',
  },
  {
    id: 'ka-015', category: 'city-guides', title: 'Delhi NCR Property Investment Guide 2024',
    preview: 'The best micro-markets, current price bands, upcoming infrastructure, and ROI forecasts for Delhi, Noida, Gurgaon, and Faridabad.',
    readTimeMin: 12, content: '',
  },
  {
    id: 'ka-016', category: 'city-guides', title: 'Mumbai Real Estate: Which Areas Are Still Affordable?',
    preview: 'From Thane to Navi Mumbai, we map out where first-time buyers can still find value in India\'s most expensive property market.',
    readTimeMin: 10, content: '',
  },
  {
    id: 'ka-017', category: 'city-guides', title: 'Bangalore IT Corridors: Best Areas for IT Professionals',
    preview: 'Whitefield, Sarjapur, HSR Layout, Electronic City â€” where to buy based on your office location, commute time, and rental yield.',
    readTimeMin: 9, content: '',
  },
  {
    id: 'ka-018', category: 'city-guides', title: 'Hyderabad vs Pune: Which City Offers Better Real Estate ROI?',
    preview: 'A data-driven comparison across price trends, appreciation, rental yields, IT job growth, and quality of life metrics.',
    readTimeMin: 8, content: '',
  },
];

export default function KnowledgePage() {
  const [activeCategory, setActiveCategory] = useState<KnowledgeArticle['category'] | 'all'>('all');

  const filtered = activeCategory === 'all' ? articles : articles.filter(a => a.category === activeCategory);

  return (
    <div style={{ minHeight: '100vh', paddingTop: '72px', backgroundColor: 'var(--bg-primary)' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '4rem 2rem' }}>

        {/* Breadcrumb */}
        <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '2rem' }}>
          <Link href="/market" style={{ textDecoration: 'none', color: 'var(--text-muted)' }}>Market</Link>
          {' / '}
          <span style={{ color: 'var(--text-primary)' }}>Knowledge Base</span>
        </div>

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: '4rem' }}>
          <span className="section-label" style={{ display: 'block', marginBottom: '1rem' }}>Â§ KNOWLEDGE BASE</span>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(2.5rem, 5vw, 4rem)', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em', margin: '0 0 1rem' }}>
            India Real Estate <em style={{ color: 'var(--text-accent)' }}>Guide.</em>
          </h1>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.95rem', color: 'var(--text-muted)', maxWidth: '560px', lineHeight: 1.65, margin: 0 }}>
            Everything you need to know about buying, financing, and investing in Indian real estate â€” written by experts, verified by data.
          </p>
        </motion.div>

        {/* Category tabs */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '3rem', borderBottom: '1px solid var(--border)', paddingBottom: '1.5rem' }}>
          <button
            onClick={() => setActiveCategory('all')}
            style={{ fontFamily: 'var(--font-sans)', fontSize: '0.7rem', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', padding: '8px 16px', border: 'none', cursor: 'pointer', backgroundColor: activeCategory === 'all' ? 'var(--bg-dark)' : 'transparent', color: activeCategory === 'all' ? 'var(--white)' : 'var(--text-muted)', transition: 'all 0.15s ease' }}
          >
            All ({articles.length})
          </button>
          {CATEGORIES.map(cat => {
            const count = articles.filter(a => a.category === cat.id).length;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                style={{ fontFamily: 'var(--font-sans)', fontSize: '0.7rem', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', padding: '8px 16px', border: 'none', cursor: 'pointer', backgroundColor: activeCategory === cat.id ? 'var(--text-accent)' : 'transparent', color: activeCategory === cat.id ? 'var(--white)' : 'var(--text-muted)', transition: 'all 0.15s ease' }}
              >
                {cat.label} ({count})
              </button>
            );
          })}
        </div>

        {/* Articles grid */}
        <motion.div
          key={activeCategory}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}
        >
          {filtered.map((article, i) => (
            <motion.div key={article.id} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.04 }}>
              <KnowledgeCard article={article} onClick={() => {}} />
            </motion.div>
          ))}
        </motion.div>

        {/* Ask Elena CTA */}
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} style={{ marginTop: '5rem', borderTop: '1px solid var(--border)', paddingTop: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '2rem' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Still have questions?</div>
            <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>Ask Elena in Hindi, English, or Hinglish â€” she can explain any concept from this guide.</p>
          </div>
          <Link href="/agent" style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', backgroundColor: 'var(--bg-dark)', color: 'var(--white)', padding: '1rem 2.5rem', textDecoration: 'none' }}>
            Ask Elena â†’
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
