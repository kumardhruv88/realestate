'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import SectionLabel from '../ui/SectionLabel';

export default function RegisterCTA() {
  const [formData, setFormData] = useState({ name: '', phone: '', city: '', budget: '' });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 4000);
  };

  const cities = [
    'Delhi NCR', 'Mumbai', 'Bangalore', 'Pune',
    'Hyderabad', 'Chennai', 'Kolkata', 'Ahmedabad', 'Other',
  ];
  const budgets = [
    'Under â‚¹30 Lakhs', 'â‚¹30â€“60 Lakhs', 'â‚¹60 Lakhsâ€“1 Cr',
    'â‚¹1â€“2 Cr', 'â‚¹2â€“5 Cr', 'â‚¹5 Cr+',
  ];

  const labelStyle: React.CSSProperties = {
    fontFamily: 'var(--font-sans)',
    fontSize: '0.7rem',
    fontWeight: 500,
    letterSpacing: '0.12em',
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.3)',
    display: 'block',
    marginBottom: '0.5rem',
  };

  return (
    <section
      style={{
        backgroundColor: 'var(--bg-dark)',
        padding: '120px 2rem',
        borderTop: '1px solid rgba(255,255,255,0.06)',
      }}
    >
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <SectionLabel sectionNumber="10" leftLabel="CONNECT" rightLabel="GET STARTED" darkMode />

        <div
          className="cta-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '6rem',
            alignItems: 'center',
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 60 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
          >
            <h2
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: 'clamp(2rem, 3.5vw, 3rem)',
                fontWeight: 700,
                color: 'var(--white)',
                lineHeight: 1.2,
                marginBottom: '1.5rem',
              }}
            >
              Your home is{' '}
              <em style={{ color: 'var(--text-accent)' }}>one conversation away.</em>
            </h2>
            <p
              style={{
                fontFamily: 'var(--font-sans)',
                fontSize: '1rem',
                color: 'rgba(255,255,255,0.5)',
                lineHeight: 1.7,
                maxWidth: '400px',
              }}
            >
              Leave your details and Elena will reach out to understand your
              needs â€” no sales pressure, no spam. Just clarity.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 60 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.15, ease: 'easeOut' }}
          >
            {submitted ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '3rem 2rem',
                  border: '1px solid rgba(181, 72, 26, 0.3)',
                }}
              >
                <div
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: '1.5rem',
                    color: 'var(--white)',
                    marginBottom: '0.75rem',
                  }}
                >
                  We&apos;ll be in touch.
                </div>
                <p className="section-label" style={{ color: 'rgba(255,255,255,0.35)' }}>
                  Elena will call you within 24 hours.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div
                  className="form-grid"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '2rem',
                    marginBottom: '2rem',
                  }}
                >
                  <div>
                    <label style={labelStyle}>Your Name</label>
                    <input
                      type="text"
                      placeholder="Arjun Mehta"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="input-underline"
                      required
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Phone Number</label>
                    <input
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="input-underline"
                      required
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Preferred City</label>
                    <select
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      className="input-underline"
                      required
                    >
                      <option value="">Select city</option>
                      {cities.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Budget Range</label>
                    <select
                      value={formData.budget}
                      onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                      className="input-underline"
                      required
                    >
                      <option value="">Select budget</option>
                      {budgets.map((b) => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-rust"
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  Connect with Elena â†’
                </button>
              </form>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
