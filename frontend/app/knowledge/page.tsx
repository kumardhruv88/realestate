'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import Link from 'next/link';
import ElenaBrain from '../components/knowledge/ElenaBrain';

export default function KnowledgePage() {
  const [selectedArticle, setSelectedArticle] = useState<{title: string, category: string} | null>(null);
  const KNOWLEDGE_CATEGORIES = [
    {
      title: 'Investment Guides',
      description: 'Master the art of real estate investment with our comprehensive market analysis and yield optimization strategies.',
      image: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&q=80&w=1000',
      articles: ['Maximizing Rental Yields in 2026', 'Emerging Corridors in NCR', 'The Luxury Real Estate Playbook']
    },
    {
      title: 'Tax & Legal',
      description: 'Navigate complex regulations, RERA guidelines, and tax optimization frameworks for property owners and NRIs.',
      image: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&q=80&w=1000',
      articles: ['Understanding RERA Carpet Area', 'Capital Gains Tax Exemptions', 'NRI Property Repatriation Rules']
    },
    {
      title: 'Market Reports',
      description: 'Data-driven insights, quarterly absorption rates, and pricing trends across India\'s top 8 metropolitan cities.',
      image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&q=80&w=1000',
      articles: ['Q3 2026 Residential Report', 'The Rise of Branded Residences', 'Commercial vs Residential Yields']
    }
  ];

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-primary)', paddingBottom: '80px' }}>
      
      {/* â”€â”€ HERO PARALLAX SECTION â”€â”€ */}
      <div className="hero-container" style={{ position: 'relative', paddingTop: '80px', paddingBottom: '60px', overflow: 'visible', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {/* Abstract 3D background elements */}
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', zIndex: 0, pointerEvents: 'none' }}>
          <motion.div 
            animate={{ rotate: 360 }} transition={{ duration: 120, repeat: Infinity, ease: 'linear' }}
            style={{ position: 'absolute', top: '-20%', left: '-10%', width: '600px', height: '600px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(181,72,26,0.1) 0%, transparent 70%)', filter: 'blur(40px)' }} 
          />
          <motion.div 
            animate={{ rotate: -360 }} transition={{ duration: 150, repeat: Infinity, ease: 'linear' }}
            style={{ position: 'absolute', bottom: '-20%', right: '-10%', width: '800px', height: '800px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(107,101,96,0.1) 0%, transparent 70%)', filter: 'blur(60px)' }} 
          />
        </div>

        <div style={{ position: 'relative', zIndex: 10, maxWidth: '1200px', width: '100%', padding: '0 40px' }} className="hero-content">
          <div className="hero-left">
            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: 'easeOut' }}>
              <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.2em', color: 'var(--text-accent)', marginBottom: '24px' }}>
                Intelligence Hub
              </div>
              <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(2.8rem, 5vw, 4rem)', fontWeight: 700, lineHeight: 1.1, color: 'var(--text-primary)', marginBottom: '32px' }}>
                Real Estate <br/>
                <span style={{ fontStyle: 'italic', color: 'var(--text-accent)', fontWeight: 700, fontSize: 'clamp(2.8rem, 5vw, 4rem)' }}>Mastery.</span>
              </h1>
              <p className="hero-subtext" style={{ fontFamily: 'var(--font-sans)', fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.8, maxWidth: '560px' }}>
                Curated intelligence, market reports, and legal frameworks to help you navigate the Indian real estate landscape with absolute clarity.
              </p>
            </motion.div>
          </div>
          
          <div className="hero-right">
            <div style={{ width: '100%', height: '480px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <ElenaBrain />
              <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', color: 'var(--text-muted)', fontStyle: 'italic', textAlign: 'center', marginTop: '16px' }}>
                Drag to explore Elena's knowledge network
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* â”€â”€ MAGAZINE STYLE GRID â”€â”€ */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 40px' }}>
        <div className="category-grid" style={{ display: 'grid', gap: '20px' }}>
          {KNOWLEDGE_CATEGORIES.map((category, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-100px' }}
              transition={{ duration: 0.6, delay: i * 0.15 }}
            >
              <div style={{ position: 'relative', height: '280px', overflow: 'hidden', borderRadius: '0px', marginBottom: '32px' }}>
                <motion.img 
                  whileHover={{ scale: 1.05 }} transition={{ duration: 0.6, ease: 'easeOut' }}
                  src={category.image} alt={category.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.3) 50%, transparent 100%)' }} />
                
                <div style={{ position: 'absolute', bottom: 0, left: 0, width: '100%', padding: '24px' }}>
                  <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem', fontWeight: 700, color: '#fff', marginBottom: '8px' }}>
                    {category.title}
                  </h2>
                  <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.82rem', fontWeight: 400, color: 'rgba(255,255,255,0.85)', lineHeight: 1.6, marginBottom: 0 }}>
                    {category.description}
                  </p>
                </div>
              </div>

              {/* Related Articles */}
              <div style={{ padding: '0 16px' }}>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.62rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--text-accent)', marginBottom: '12px' }}>
                  Latest in {category.title}
                </div>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column' }}>
                  {category.articles.map((article, j) => (
                    <li key={j} className="article-row">
                      <button onClick={() => setSelectedArticle({title: article, category: category.title})} style={{ width: '100%', background: 'none', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left', outline: 'none' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingTop: '12px', paddingBottom: '12px' }}>
                          <span className="article-title" style={{ fontFamily: 'var(--font-serif)', fontWeight: 400, fontSize: '0.95rem', color: 'var(--text-primary)', transition: 'color 0.2s ease' }}>
                            {article}
                          </span>
                          <span className="article-arrow" style={{ fontSize: '0.85rem', color: 'var(--text-muted)', transition: 'color 0.2s ease' }}>â†’</span>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* â”€â”€ ARTICLE MODAL â”€â”€ */}
      <AnimatePresence>
        {selectedArticle && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
              onClick={() => setSelectedArticle(null)}
              style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(26,26,24,0.6)', backdropFilter: 'blur(4px)' }} 
            />
            <motion.div 
              initial={{ opacity: 0, y: 20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.98 }} transition={{ duration: 0.3, ease: 'easeOut' }}
              style={{ position: 'relative', zIndex: 10, backgroundColor: 'var(--bg-primary)', width: '100%', maxWidth: '720px', maxHeight: '85vh', overflowY: 'auto', borderRadius: '0', boxShadow: '0 24px 48px rgba(0,0,0,0.2)' }}
            >
              <div style={{ position: 'sticky', top: 0, backgroundColor: 'var(--bg-primary)', borderBottom: '1px solid var(--border)', padding: '24px 32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 11 }}>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--text-accent)' }}>
                  {selectedArticle.category}
                </div>
                <button onClick={() => setSelectedArticle(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <X size={20} />
                </button>
              </div>
              <div style={{ padding: '40px' }}>
                <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2.4rem', fontWeight: 400, color: 'var(--text-primary)', marginBottom: '32px', lineHeight: 1.2, letterSpacing: '-0.02em' }}>
                  {selectedArticle.title}
                </h2>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.95rem', color: 'var(--text-muted)', lineHeight: 1.8 }}>
                  <p style={{ marginBottom: '1.5rem', fontSize: '1.05rem', color: 'var(--text-primary)', fontWeight: 300 }}>
                    This is a premium intelligence brief on <span style={{ fontWeight: 400, color: 'var(--text-accent)' }}>{selectedArticle.title}</span>, offering critical insights and data-driven analysis for High-Net-Worth investors and institutional buyers.
                  </p>
                  <p style={{ marginBottom: '1.5rem' }}>
                    The current macroeconomic environment presents a unique opportunity in the Indian real estate sector. With evolving regulatory frameworks like RERA and dynamic capital gains structures, navigating this landscape requires unparalleled expertise and localized market intelligence.
                  </p>
                  <p style={{ marginBottom: '2rem' }}>
                    Our proprietary data models continue to track micro-market performance, revealing hidden value in premium residential and Grade-A commercial assets.
                  </p>
                  <hr style={{ border: 'none', borderTop: '1px solid var(--border)', marginBottom: '2rem' }} />
                  <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem', fontWeight: 400, color: 'var(--text-primary)', marginBottom: '1rem', letterSpacing: '-0.01em' }}>Strategic Outlook</h3>
                  <p style={{ marginBottom: '1.5rem' }}>
                    Quarterly tracking indicates sustained absorption rates across premium asset classes. As infrastructure projects mature and connectivity improves, emerging corridors are demonstrating significant yield compression, driving capital values upwards. 
                  </p>
                  <p style={{ fontWeight: 300 }}>
                    For a detailed consultation and bespoke advisory on leveraging these insights for your portfolio, connect with Elena's intelligence team.
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style jsx>{`
        .hero-content {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .hero-left {
          width: 55%;
        }
        .hero-right {
          width: 45%;
        }
        .hero-subtext {
          margin: 0;
        }
        .category-grid {
          grid-template-columns: repeat(3, 1fr);
        }
        .article-row:hover .article-title, .article-row:hover .article-arrow {
          color: var(--text-accent) !important;
        }

        @media (max-width: 992px) {
          .category-grid {
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          }
        }

        @media (max-width: 768px) {
          .hero-content {
            flex-direction: column;
            text-align: center;
          }
          .hero-left {
            width: 100%;
          }
          .hero-right {
            display: none;
          }
          .hero-subtext {
            margin: 0 auto;
            text-align: center;
          }
          .hero-container {
            min-height: 50vh;
          }
        }
      `}</style>
    </div>
  );
}
