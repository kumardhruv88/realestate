'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { Globe, Shield, Landmark, FileText, ChevronDown, ChevronUp, ArrowRight } from 'lucide-react';
import { mockProperties } from '../lib/mockData';
import PropertyCard from '../components/properties/PropertyCard';

const PROCESS_STEPS = [
  { num: '01', title: 'Consult Elena', desc: 'Tell Elena your budget, preferred city, and timeline in any language. She will shortlist verified, NRI-eligible properties.' },
  { num: '02', title: 'Legal & FEMA Check', desc: 'We verify each property is compliant with FEMA regulations. NRIs can purchase residential and commercial properties â€” not agricultural land.' },
  { num: '03', title: 'Virtual Tour', desc: "Watch narrated virtual tours of shortlisted properties from your device, anywhere in the world. No flights required for initial screening." },
  { num: '04', title: 'Power of Attorney (Optional)', desc: 'Appoint a trusted person in India via a notarized PoA to execute documents on your behalf.' },
  { num: '05', title: 'Home Loan & Remittance', desc: 'NRIs can avail home loans from Indian banks. EMIs are payable from NRE/NRO accounts. Rental income is freely repatriable.' },
  { num: '06', title: 'Possession & Rental Management', desc: 'Our broker partners handle possession, keys, and can manage your rental property end-to-end.' },
];

const FAQS = [
  { q: 'Can NRIs buy any type of property in India?', a: 'NRIs can buy residential and commercial properties without any restriction. However, they cannot purchase agricultural land, plantation property, or farmhouses without prior approval from RBI.' },
  { q: 'How many properties can an NRI own in India?', a: 'There is no limit on the number of residential or commercial properties an NRI can own in India. The investment can be funded through NRE, NRO, or FCNR accounts.' },
  { q: 'What is the TDS rate when NRI sells property?', a: 'When an NRI sells property, the buyer must deduct TDS at 20% for long-term capital gains (property held > 2 years) and at 30% for short-term gains. Form 27Q must be filed.' },
  { q: 'Can NRIs repatriate proceeds from property sale?', a: 'Yes. NRIs can repatriate up to USD 1 million per financial year from the sale of residential property (maximum 2 properties). The property must have been purchased with inward remittances or NRE/FCNR funds.' },
  { q: 'What documents do NRIs need to buy property in India?', a: 'Passport, OCI/PIO card, PAN card, NRE/NRO bank account details, overseas address proof, passport-size photographs, and property documents. Power of Attorney if purchasing remotely.' },
  { q: 'Can NRIs get home loans from Indian banks?', a: 'Yes. Major banks like SBI, HDFC, Axis, and ICICI offer NRI home loans with competitive rates. The maximum tenure is usually 20 years and loan-to-value ratio up to 80%.' },
];

export default function NRIPage() {
  const [openFAQ, setOpenFAQ] = useState<number | null>(null);
  const nriProps = mockProperties.filter(p => p.nriEligible !== false).slice(0, 4);

  return (
    <div style={{ minHeight: '100vh', paddingTop: '72px', backgroundColor: 'var(--bg-primary)' }}>

      {/* Hero */}
      <section style={{ maxWidth: '1200px', margin: '0 auto', padding: '6rem 2rem 5rem', borderBottom: '1px solid var(--border)' }}>
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
          <span className="section-label" style={{ display: 'block', marginBottom: '1.5rem' }}>Â§ NRI INVESTMENT DESK</span>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(3rem, 6vw, 5.5rem)', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.03em', lineHeight: 1.05, margin: '0 0 2rem', maxWidth: '700px' }}>
            Invest in India,<br /><em style={{ color: 'var(--text-accent)' }}>from anywhere.</em>
          </h1>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: '1.05rem', color: 'var(--text-muted)', maxWidth: '520px', lineHeight: 1.7, margin: '0 0 3rem' }}>
            Navigate FEMA, TDS, repatriation, and remote buying with Elena â€” India's first multilingual AI property advisor built for the global Indian.
          </p>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <Link href="/agent" style={{ fontFamily: 'var(--font-sans)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', backgroundColor: 'var(--text-accent)', color: 'var(--white)', padding: '1rem 2.5rem', textDecoration: 'none' }}>
              Talk to Elena â†’
            </Link>
            <Link href="#how-to-buy" style={{ fontFamily: 'var(--font-sans)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', border: '1px solid var(--border)', color: 'var(--text-primary)', padding: '1rem 2.5rem', textDecoration: 'none' }}>
              How to Buy Remotely
            </Link>
          </div>
        </motion.div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', borderTop: '1px solid var(--border)', marginTop: '5rem' }}>
          {[
            { val: '$13.1B', label: 'NRI Remittances to Real Estate (2023)' },
            { val: '18.5%', label: 'Avg. Return on Bangalore Real Estate' },
            { val: 'â‚¹1M', label: 'Annual Repatriation Limit per Person' },
            { val: '0%', label: 'Restriction on Residential Properties' },
          ].map((s, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
              style={{ padding: '2rem 0', borderRight: i < 3 ? '1px solid var(--border)' : 'none', paddingRight: '2rem', paddingLeft: i > 0 ? '2rem' : 0 }}>
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: '2.2rem', color: 'var(--text-accent)', marginBottom: '0.5rem' }}>{s.val}</div>
              <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>{s.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Guide sections */}
      <section style={{ maxWidth: '1200px', margin: '0 auto', padding: '5rem 2rem', borderBottom: '1px solid var(--border)' }}>
        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(1.8rem, 3vw, 2.5rem)', color: 'var(--text-primary)', marginBottom: '3rem' }}>Key Regulations for NRI Buyers</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1px', border: '1px solid var(--border)' }}>
          {[
            { icon: Globe, title: 'FEMA Guidelines', body: 'Foreign Exchange Management Act governs NRI property purchases. No RBI approval needed for residential or commercial property. Agricultural land and farmhouses are prohibited.' },
            { icon: Landmark, title: 'Home Loan', body: 'NRIs can avail home loans up to 80% LTV in Indian rupees. EMIs are payable from NRE, NRO, or FCNR (B) accounts. Maximum tenure is 20 years.' },
            { icon: FileText, title: 'TDS Obligations', body: 'Buyers deduct 20% TDS on long-term gains (held >2 years) or 30% on short-term gains when buying from NRI sellers. Filing Form 27Q is mandatory.' },
            { icon: Shield, title: 'Repatriation Rules', body: 'Sale proceeds are repatriable up to USD 1 million per financial year. Property must have been acquired through inward remittances or NRE/FCNR funds.' },
          ].map((item, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
              style={{ padding: '2.5rem', backgroundColor: 'var(--white)', borderRight: i < 3 ? '1px solid var(--border)' : 'none' }}>
              <item.icon size={22} color="var(--text-accent)" style={{ marginBottom: '1rem' }} />
              <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.15rem', color: 'var(--text-primary)', marginBottom: '0.75rem' }}>{item.title}</h3>
              <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.83rem', color: 'var(--text-muted)', lineHeight: 1.65, margin: 0 }}>{item.body}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How to buy remotely */}
      <section id="how-to-buy" style={{ maxWidth: '1200px', margin: '0 auto', padding: '5rem 2rem', borderBottom: '1px solid var(--border)' }}>
        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(1.8rem, 3vw, 2.5rem)', color: 'var(--text-primary)', marginBottom: '3.5rem' }}>How to Buy Remotely</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
          {PROCESS_STEPS.map((step, i) => (
            <motion.div key={i} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}
              style={{ display: 'flex', gap: '2rem', alignItems: 'flex-start', padding: '2rem 0', borderBottom: i < PROCESS_STEPS.length - 1 ? '1px solid var(--border)' : 'none' }}>
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', color: 'var(--text-accent)', fontWeight: 700, flexShrink: 0, width: '3.5rem', lineHeight: 1 }}>{step.num}</div>
              <div>
                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>{step.title}</h3>
                <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.65, margin: 0 }}>{step.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Featured NRI Properties */}
      {nriProps.length > 0 && (
        <section style={{ maxWidth: '1200px', margin: '0 auto', padding: '5rem 2rem', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '3rem' }}>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(1.8rem, 3vw, 2.5rem)', color: 'var(--text-primary)', margin: 0 }}>NRI-Eligible Properties</h2>
            <Link href="/properties" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-accent)', textDecoration: 'none' }}>
              View All <ArrowRight size={13} />
            </Link>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem' }}>
            {nriProps.map((prop, i) => <PropertyCard key={prop.id} property={prop} index={i} />)}
          </div>
        </section>
      )}

      {/* FAQ */}
      <section style={{ maxWidth: '1200px', margin: '0 auto', padding: '5rem 2rem 6rem' }}>
        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(1.8rem, 3vw, 2.5rem)', color: 'var(--text-primary)', marginBottom: '3rem' }}>Frequently Asked Questions</h2>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {FAQS.map((faq, i) => (
            <div key={i} style={{ borderBottom: '1px solid var(--border)' }}>
              <button
                onClick={() => setOpenFAQ(openFAQ === i ? null : i)}
                style={{ width: '100%', textAlign: 'left', padding: '1.5rem 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'transparent', border: 'none', cursor: 'pointer' }}
              >
                <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)', paddingRight: '2rem' }}>{faq.q}</span>
                {openFAQ === i ? <ChevronUp size={18} color="var(--text-muted)" /> : <ChevronDown size={18} color="var(--text-muted)" />}
              </button>
              <AnimatePresence>
                {openFAQ === i && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} style={{ overflow: 'hidden' }}>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.7, paddingBottom: '1.5rem', margin: 0 }}>{faq.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
