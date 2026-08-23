"use client";

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { mockCities } from '../lib/mockData';

// Expanded city intelligence data
export const CITY_INTEL: Record<string, {
  tagline: string;
  avgPSF: number;
  growth1Y: string;
  rentalYield: string;
  description: string;
  hotLocalities: { name: string; psf: string; change: string }[];
  budgetRecs: { label: string; from: string; areas: string }[];
}> = {
  'Delhi NCR': {
    tagline: 'India\'s Capital. Its Most Complex Market.',
    avgPSF: 8500,
    growth1Y: '+14.8%',
    rentalYield: '2.8â€“3.2%',
    description: 'Delhi NCR remains India\'s largest residential real estate market. Gurgaon commands premium prices driven by corporate demand, while Noida\'s expressway corridor offers extraordinary value with rapid infrastructure upgrades. Greater Noida West is the fastest appreciating micro-market in the country.',
    hotLocalities: [
      { name: 'Sector 150, Noida', psf: 'â‚¹5,800', change: '+18.4%' },
      { name: 'Golf Course Ext Rd, GGN', psf: 'â‚¹11,200', change: '+14.8%' },
      { name: 'Dwarka Expressway', psf: 'â‚¹8,200', change: '+15.2%' },
      { name: 'Greater Noida West', psf: 'â‚¹4,200', change: '+12.6%' },
    ],
    budgetRecs: [
      { label: 'Under â‚¹50L', from: 'â‚¹32L', areas: 'Greater Noida Ext, Siddharth Vihar, Raj Nagar Ext' },
      { label: 'â‚¹50L â€“ â‚¹1Cr', from: 'â‚¹55L', areas: 'Noida Sector 150, Noida Ext, Indirapuram' },
      { label: 'â‚¹1Cr â€“ â‚¹2.5Cr', from: 'â‚¹1.1Cr', areas: 'Gurgaon Sectors 81â€“95, DLF Phase 5, Dwarka Expressway' },
      { label: 'Luxury â‚¹2.5Cr+', from: 'â‚¹2.8Cr', areas: 'Golf Course Road, DLF Crest, Vatika India Next' },
    ],
  },
  'Mumbai': {
    tagline: 'India\'s Financial Heart. The Most Expensive Square Foot.',
    avgPSF: 24000,
    growth1Y: '+11.2%',
    rentalYield: '3.4â€“4.1%',
    description: 'Mumbai is India\'s priciest market but also its most liquid. South Mumbai remains aspirational; the western suburbs from Andheri to Borivali offer middle-segment value. The Thane and Navi Mumbai corridors are becoming the city\'s relief valve for value-seekers.',
    hotLocalities: [
      { name: 'Bandra, Mumbai', psf: 'â‚¹42,000', change: '+9.6%' },
      { name: 'Powai, Mumbai', psf: 'â‚¹18,200', change: '+13.2%' },
      { name: 'Chembur', psf: 'â‚¹18,500', change: '+14.8%' },
      { name: 'Dombivli East', psf: 'â‚¹8,400', change: '+16.2%' },
    ],
    budgetRecs: [
      { label: 'Under â‚¹80L', from: 'â‚¹65L', areas: 'Dombivli, Ambernath, Badlapur' },
      { label: 'â‚¹80L â€“ â‚¹1.5Cr', from: 'â‚¹82L', areas: 'Thane, Navi Mumbai, Airoli' },
      { label: 'â‚¹1.5Cr â€“ â‚¹3Cr', from: 'â‚¹1.6Cr', areas: 'Powai, Chembur, Ghatkopar' },
      { label: 'Luxury â‚¹3Cr+', from: 'â‚¹3.2Cr', areas: 'Bandra, Worli, Lower Parel, Juhu' },
    ],
  },
  'Bangalore': {
    tagline: 'India\'s Silicon Valley. The Highest Rental Yields.',
    avgPSF: 9200,
    growth1Y: '+16.8%',
    rentalYield: '3.8â€“4.4%',
    description: 'Bangalore\'s tech-sector workforce continues to absorb new supply at a rapid pace. Whitefield, Sarjapur Road, and Electronic City form the golden triangle for working professionals. The North Bangalore corridor near the airport is the next major growth story.',
    hotLocalities: [
      { name: 'Whitefield', psf: 'â‚¹8,400', change: '+16.4%' },
      { name: 'Sarjapur Road', psf: 'â‚¹7,800', change: '+14.8%' },
      { name: 'Hebbal', psf: 'â‚¹10,200', change: '+13.2%' },
      { name: 'Devanahalli (Aero City)', psf: 'â‚¹5,200', change: '+22.4%' },
    ],
    budgetRecs: [
      { label: 'Under â‚¹60L', from: 'â‚¹48L', areas: 'Yelahanka, Jigani, Hoskote' },
      { label: 'â‚¹60L â€“ â‚¹1.2Cr', from: 'â‚¹65L', areas: 'Electronic City, Sarjapur Rd, Whitefield' },
      { label: 'â‚¹1.2Cr â€“ â‚¹2.5Cr', from: 'â‚¹1.3Cr', areas: 'Koramangala, Indira Nagar, Jayanagar' },
      { label: 'Luxury â‚¹2.5Cr+', from: 'â‚¹2.8Cr', areas: 'UB City, Richmond Town, Sadashivanagar' },
    ],
  },
  'Pune': {
    tagline: 'The Student City That Became a Tech Hub.',
    avgPSF: 7800,
    growth1Y: '+9.4%',
    rentalYield: '3.2â€“3.8%',
    description: 'Pune offers the best quality-of-life to cost ratio among India\'s tier-1 cities. The Hinjewadi-Wakad corridor drives the western suburbs, while the eastern corridors of Hadapsar and Kharadi serve the IT parks. Kothrud remains the enduring residential benchmark.',
    hotLocalities: [
      { name: 'Wakad', psf: 'â‚¹7,400', change: '+11.8%' },
      { name: 'Baner', psf: 'â‚¹9,200', change: '+8.6%' },
      { name: 'Kharadi', psf: 'â‚¹7,800', change: '+12.2%' },
      { name: 'Hinjewadi', psf: 'â‚¹6,400', change: '+14.6%' },
    ],
    budgetRecs: [
      { label: 'Under â‚¹45L', from: 'â‚¹38L', areas: 'Wagholi, Undri, Pisoli' },
      { label: 'â‚¹45L â€“ â‚¹90L', from: 'â‚¹48L', areas: 'Hinjewadi, Wakad, Ravet' },
      { label: 'â‚¹90L â€“ â‚¹1.8Cr', from: 'â‚¹92L', areas: 'Baner, Balewadi, Kharadi' },
      { label: 'Luxury â‚¹1.8Cr+', from: 'â‚¹2Cr', areas: 'Koregaon Park, Kalyani Nagar, Kothrud' },
    ],
  },
  'Hyderabad': {
    tagline: 'HITEC City\'s Secret: Still Affordable.',
    avgPSF: 6500,
    growth1Y: '+13.2%',
    rentalYield: '3.4â€“4.0%',
    description: 'Hyderabad has emerged as the most investor-friendly major city in India, offering tech-sector demand with relatively affordable prices. Gachibowli and HITEC City drive premium segments, while Kondapur and Narsingi provide exceptional value.',
    hotLocalities: [
      { name: 'Gachibowli', psf: 'â‚¹7,800', change: '+14.4%' },
      { name: 'Kondapur', psf: 'â‚¹6,400', change: '+13.8%' },
      { name: 'Narsingi', psf: 'â‚¹5,200', change: '+18.2%' },
      { name: 'Kompally', psf: 'â‚¹4,800', change: '+16.4%' },
    ],
    budgetRecs: [
      { label: 'Under â‚¹50L', from: 'â‚¹38L', areas: 'Kompally, LB Nagar, Uppal' },
      { label: 'â‚¹50L â€“ â‚¹1Cr', from: 'â‚¹52L', areas: 'Narsingi, Manikonda, Miyapur' },
      { label: 'â‚¹1Cr â€“ â‚¹2Cr', from: 'â‚¹1.1Cr', areas: 'Kondapur, Madhapur, Kokapet' },
      { label: 'Luxury â‚¹2Cr+', from: 'â‚¹2.2Cr', areas: 'Gachibowli, HITEC City, Banjara Hills' },
    ],
  },
  'Chennai': {
    tagline: 'South India\'s Heritage Capital. Growing Steadily.',
    avgPSF: 7200,
    growth1Y: '+8.4%',
    rentalYield: '2.8â€“3.4%',
    description: 'Chennai remains a steady, conservative market with strong end-user demand. The OMR (Old Mahabalipuram Road) IT corridor drives residential absorption in the south, while Anna Nagar and Adyar hold premium status in the city proper.',
    hotLocalities: [
      { name: 'Perungudi (OMR)', psf: 'â‚¹6,800', change: '+9.6%' },
      { name: 'Sholinganallur', psf: 'â‚¹6,200', change: '+8.8%' },
      { name: 'Ambattur', psf: 'â‚¹5,400', change: '+11.2%' },
      { name: 'Pallavaram', psf: 'â‚¹5,800', change: '+10.4%' },
    ],
    budgetRecs: [
      { label: 'Under â‚¹50L', from: 'â‚¹42L', areas: 'Tambaram, Perambur, Avadi' },
      { label: 'â‚¹50L â€“ â‚¹1Cr', from: 'â‚¹55L', areas: 'Sholinganallur, Ambattur, Pallavaram' },
      { label: 'â‚¹1Cr â€“ â‚¹2Cr', from: 'â‚¹1.1Cr', areas: 'Perungudi, Velachery, Medavakkam' },
      { label: 'Luxury â‚¹2Cr+', from: 'â‚¹2.2Cr', areas: 'Anna Nagar, Adyar, Nungambakkam' },
    ],
  },
  'Kolkata': {
    tagline: 'City of Joy. India\'s Best Value-for-Money Market.',
    avgPSF: 5800,
    growth1Y: '+7.2%',
    rentalYield: '3.0â€“3.6%',
    description: 'Kolkata offers India\'s best value in real estate for liveable, mid-size city infrastructure. New Town (Rajarhat) has transformed the market with modern townships. South Kolkata â€” Ballygunge, Gariahat, and Alipore â€” retain old-money prestige.',
    hotLocalities: [
      { name: 'New Town, Rajarhat', psf: 'â‚¹5,200', change: '+11.4%' },
      { name: 'Behala', psf: 'â‚¹4,400', change: '+8.6%' },
      { name: 'Barasat', psf: 'â‚¹3,800', change: '+9.2%' },
      { name: 'Tollygunge', psf: 'â‚¹6,400', change: '+7.8%' },
    ],
    budgetRecs: [
      { label: 'Under â‚¹35L', from: 'â‚¹28L', areas: 'Barasat, Baruipur, Sonarpur' },
      { label: 'â‚¹35L â€“ â‚¹75L', from: 'â‚¹38L', areas: 'New Town, Rajarhat, Behala' },
      { label: 'â‚¹75L â€“ â‚¹1.5Cr', from: 'â‚¹78L', areas: 'EM Bypass, Tollygunge, Kasba' },
      { label: 'Luxury â‚¹1.5Cr+', from: 'â‚¹1.6Cr', areas: 'Alipore, Ballygunge, Park Street' },
    ],
  },
  'Ahmedabad': {
    tagline: 'Gujarat\'s Business Capital. Silent Appreciation.',
    avgPSF: 5200,
    growth1Y: '+10.8%',
    rentalYield: '3.2â€“3.8%',
    description: 'Ahmedabad has emerged as one of India\'s most consistent real estate markets, buoyed by Gujarat\'s strong industrial growth and improving connectivity through the Ahmedabad-Mumbai bullet train corridor. SG Highway and Sarkhej-Gandhinagar Highway lead demand.',
    hotLocalities: [
      { name: 'SG Highway', psf: 'â‚¹5,800', change: '+12.4%' },
      { name: 'Bopal', psf: 'â‚¹4,200', change: '+14.8%' },
      { name: 'Prahlad Nagar', psf: 'â‚¹6,400', change: '+9.6%' },
      { name: 'Shela', psf: 'â‚¹3,800', change: '+16.2%' },
    ],
    budgetRecs: [
      { label: 'Under â‚¹40L', from: 'â‚¹32L', areas: 'Shela, Bavla, Sanand' },
      { label: 'â‚¹40L â€“ â‚¹80L', from: 'â‚¹42L', areas: 'Bopal, Ghuma, Makarba' },
      { label: 'â‚¹80L â€“ â‚¹1.5Cr', from: 'â‚¹85L', areas: 'SG Highway, Vastrapur, Satellite' },
      { label: 'Luxury â‚¹1.5Cr+', from: 'â‚¹1.6Cr', areas: 'Prahlad Nagar, Ambli, Thaltej' },
    ],
  },
};

const FAQS = [
  {
    q: 'Is it a good time to buy property in India right now?',
    a: 'Yes â€” most tier-1 markets are in the upturn phase of the real estate cycle. Interest rates have stabilised and new project launches are being absorbed quickly. Waiting longer typically means paying a higher entry price, especially in high-growth corridors like Noida Sector 150, Bangalore Devanahalli, and Hyderabad Narsingi.',
  },
  {
    q: 'What is RERA and why does it matter?',
    a: 'RERA (Real Estate Regulatory Authority) is India\'s property regulation authority introduced in 2016. All projects above 500 sqm must be registered. RERA ensures builders cannot divert funds, must deliver on time, and gives buyers legal recourse. Always verify RERA registration before buying any under-construction property.',
  },
  {
    q: 'What is a good rental yield in India?',
    a: 'Average rental yields in India range from 2.5â€“4.5% annually. Bangalore and Hyderabad currently offer the best yields (3.8â€“4.4%) driven by IT workforce demand. Mumbai offers high yields in pockets like Powai and Chembur (3.4â€“4.1%). Any yield above 3.5% is considered healthy for Indian real estate.',
  },
  {
    q: 'How do I compare properties across different cities?',
    a: 'Use our Compare tool to set properties side-by-side, or ask Elena to walk you through a multi-city comparison. Key metrics: price per sqft, rental yield, appreciation history, RERA status, and builder track record.',
  },
];

// City comparison data
const CITY_COMPARE = [
  { city: 'Bangalore', avgPSF: 'â‚¹9,200', growth: '+16.8%', yield: '3.8â€“4.4%', sentiment: 'Bullish' },
  { city: 'Hyderabad', avgPSF: 'â‚¹6,500', growth: '+13.2%', yield: '3.4â€“4.0%', sentiment: 'Strong' },
  { city: 'Pune', avgPSF: 'â‚¹7,800', growth: '+9.4%', yield: '3.2â€“3.8%', sentiment: 'Stable' },
  { city: 'Delhi NCR', avgPSF: 'â‚¹8,500', growth: '+14.8%', yield: '2.8â€“3.2%', sentiment: 'Bullish' },
  { city: 'Mumbai', avgPSF: 'â‚¹24,000', growth: '+11.2%', yield: '3.4â€“4.1%', sentiment: 'Strong' },
  { city: 'Chennai', avgPSF: 'â‚¹7,200', growth: '+8.4%', yield: '2.8â€“3.4%', sentiment: 'Stable' },
  { city: 'Kolkata', avgPSF: 'â‚¹5,800', growth: '+7.2%', yield: '3.0â€“3.6%', sentiment: 'Neutral' },
  { city: 'Ahmedabad', avgPSF: 'â‚¹5,200', growth: '+10.8%', yield: '3.2â€“3.8%', sentiment: 'Strong' },
];

// Expanded city card for deep-dive sections
function CityDeepDive({ city }: { city: typeof mockCities[0] }) {
  const intel = CITY_INTEL[city.name];
  if (!intel) return null;

  return (
    <div style={{ border: '1px solid var(--border)', marginBottom: '2px', backgroundColor: 'var(--white)' }}>
      {/* Header */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '0' }}>
        <div style={{ position: 'relative', height: '240px', overflow: 'hidden' }}>
          <img src={city.image} alt={city.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to right, transparent 60%, rgba(255,255,255,0.5))' }} />
          <div style={{ position: 'absolute', bottom: 20, left: 20 }}>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.6rem', color: 'white', marginBottom: '4px' }}>{city.name}</h2>
            <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'rgba(255,255,255,0.7)' }}>{city.state}</div>
          </div>
        </div>

        <div style={{ padding: '24px' }}>
          {/* Stats row */}
          <div style={{ display: 'flex', gap: '0', marginBottom: '20px', border: '1px solid var(--border)' }}>
            {[
              { label: 'Avg PSF', val: `â‚¹${intel.avgPSF.toLocaleString('en-IN')}` },
              { label: '1Y Growth', val: intel.growth1Y, accent: true },
              { label: 'Rental Yield', val: intel.rentalYield },
              { label: 'Listings', val: city.propertyCount.toLocaleString('en-IN') },
            ].map((s, i) => (
              <div key={s.label} style={{ flex: 1, padding: '14px 16px', borderRight: i < 3 ? '1px solid var(--border)' : 'none', textAlign: 'center' }}>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.62rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '6px' }}>{s.label}</div>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.1rem', color: s.accent ? 'var(--text-accent)' : 'var(--text-primary)' }}>{s.val}</div>
              </div>
            ))}
          </div>

          {/* Description */}
          <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.7, marginBottom: '16px' }}>{intel.description}</div>

          {/* Hot localities */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
            {intel.hotLocalities.map(loc => (
              <div key={loc.name} style={{ border: '1px solid var(--border)', padding: '8px 14px', display: 'flex', gap: '12px', alignItems: 'center' }}>
                <div>
                  <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.75rem', color: 'var(--text-primary)', fontWeight: 600 }}>{loc.name}</div>
                  <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', color: 'var(--text-muted)' }}>{loc.psf}/sqft</div>
                </div>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--text-accent)', fontWeight: 600 }}>{loc.change}</div>
              </div>
            ))}
          </div>

          {/* Budget recommendations */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
            {intel.budgetRecs.map(rec => (
              <div key={rec.label} style={{ background: 'var(--bg-primary)', padding: '10px 14px' }}>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', color: 'var(--text-accent)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '2px' }}>{rec.label}</div>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: '2px' }}>From {rec.from}</div>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', color: 'var(--text-muted)' }}>{rec.areas}</div>
              </div>
            ))}
          </div>

          <Link href={`/cities/${city.id}`} style={{ textDecoration: 'none' }}>
            <button style={{ marginTop: '16px', border: '1px solid var(--text-accent)', padding: '10px 20px', background: 'transparent', fontFamily: 'var(--font-sans)', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-accent)', cursor: 'pointer' }}>
              View {city.name} listings â†’
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}

// FAQ accordion item
function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ borderBottom: '1px solid var(--border)' }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 0', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
      >
        <span style={{ fontFamily: 'var(--font-serif)', fontSize: '1rem', color: 'var(--text-primary)', paddingRight: '24px' }}>{q}</span>
        <ChevronDown size={18} color="var(--text-muted)" style={{ flexShrink: 0, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.3s' }} />
      </button>
      {open && (
        <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.7, paddingBottom: '20px' }}>
          {a}
        </div>
      )}
    </div>
  );
}

export default function CitiesPage() {
  return (
    <main style={{ paddingTop: '72px', minHeight: '100vh', backgroundColor: 'var(--bg-primary)' }}>
      {/* â”€â”€ HERO â”€â”€ */}
      <div style={{ backgroundColor: 'var(--bg-primary)', padding: '60px 0' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--text-muted)' }}>Â§ 01 / WHERE WE OPERATE</span>
            <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', color: 'var(--text-muted)' }}>28 Cities Â· 12,000+ Listings</span>
          </div>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(2.2rem, 4vw, 3.5rem)', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.05, marginBottom: '16px' }}>
            Cities, <em style={{ color: 'var(--text-accent)' }}>explored.</em>
          </h1>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.92rem', color: 'var(--text-muted)', lineHeight: 1.6, maxWidth: '540px' }}>
            Each city has its own rhythm. We break down India's top 8 real estate markets â€” pricing, growth, and where to buy at every budget.
          </p>
        </div>
      </div>

      {/* â”€â”€ CITY GRID â”€â”€ */}
      <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '60px 2rem 0' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1px', backgroundColor: 'var(--border)', marginBottom: '60px' }}>
          {mockCities.map(city => (
            <a key={city.id} href={`#city-${city.id}`} style={{ textDecoration: 'none' }}>
              <div style={{ position: 'relative', height: '240px', overflow: 'hidden', cursor: 'pointer', display: 'block' }}
                onMouseEnter={e => { const img = e.currentTarget.querySelector('img') as HTMLImageElement; if (img) img.style.transform = 'scale(1.04)'; }}
                onMouseLeave={e => { const img = e.currentTarget.querySelector('img') as HTMLImageElement; if (img) img.style.transform = 'scale(1)'; }}
              >
                <img src={city.image} alt={city.name} style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.4s ease' }} />
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(26,26,24,0.9) 0%, transparent 55%)' }} />
                <div style={{ position: 'absolute', top: 12, right: 12 }}>
                  {city.trending && <span style={{ background: 'var(--text-accent)', color: 'white', fontFamily: 'var(--font-sans)', fontSize: '0.6rem', textTransform: 'uppercase', letterSpacing: '0.1em', padding: '3px 8px' }}>HOT</span>}
                </div>
                <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '20px 16px' }}>
                  <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem', color: 'white', marginBottom: '4px' }}>{city.name}</h2>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.62rem', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{city.propertyCount.toLocaleString('en-IN')} listings</span>
                    <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', color: 'var(--text-accent)' }}>â‚¹{city.avgPricePSF.toLocaleString('en-IN')}/sqft</span>
                  </div>
                </div>
              </div>
            </a>
          ))}
        </div>

        {/* â”€â”€ CITY COMPARISON TABLE â”€â”€ */}
        <div style={{ marginBottom: '60px' }}>
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', color: 'var(--text-primary)', marginBottom: '24px' }}>City Comparison</h2>
          <div style={{ border: '1px solid var(--border)', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--bg-dark)' }}>
                  {['City', 'Avg PSF', '1Y Growth', 'Rental Yield', 'Market Sentiment'].map(h => (
                    <th key={h} style={{ padding: '14px 20px', fontFamily: 'var(--font-sans)', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'rgba(255,255,255,0.6)', textAlign: 'left' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {CITY_COMPARE.map((row, i) => (
                  <tr key={row.city} style={{ backgroundColor: i % 2 === 0 ? 'var(--white)' : 'var(--bg-primary)', borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '16px 20px', fontFamily: 'var(--font-serif)', fontSize: '0.95rem', color: 'var(--text-primary)' }}>{row.city}</td>
                    <td style={{ padding: '16px 20px', fontFamily: 'var(--font-sans)', fontSize: '0.88rem', color: 'var(--text-primary)' }}>{row.avgPSF}</td>
                    <td style={{ padding: '16px 20px', fontFamily: 'var(--font-sans)', fontSize: '0.88rem', color: 'var(--text-accent)', fontWeight: 600 }}>{row.growth}</td>
                    <td style={{ padding: '16px 20px', fontFamily: 'var(--font-sans)', fontSize: '0.88rem', color: 'var(--text-primary)' }}>{row.yield}</td>
                    <td style={{ padding: '16px 20px', fontFamily: 'var(--font-sans)', fontSize: '0.82rem' }}>
                      <span style={{ 
                        display: 'inline-flex', alignItems: 'center', gap: '6px',
                        padding: '4px 10px', borderRadius: '4px',
                        backgroundColor: row.sentiment === 'Bullish' ? 'rgba(181,72,26,0.1)' : row.sentiment === 'Strong' ? 'rgba(181,72,26,0.05)' : row.sentiment === 'Stable' ? 'rgba(107,101,96,0.1)' : 'var(--bg-primary)',
                        color: row.sentiment === 'Bullish' ? '#B5481A' : row.sentiment === 'Strong' ? '#C25D32' : row.sentiment === 'Stable' ? 'var(--text-primary)' : 'var(--text-muted)',
                        border: '1px solid',
                        borderColor: row.sentiment === 'Bullish' ? 'rgba(181,72,26,0.2)' : row.sentiment === 'Strong' ? 'rgba(181,72,26,0.15)' : 'rgba(107,101,96,0.2)'
                      }}>
                        <span style={{ 
                          width: '6px', height: '6px', borderRadius: '50%',
                          backgroundColor: row.sentiment === 'Bullish' ? '#B5481A' : row.sentiment === 'Strong' ? '#C25D32' : row.sentiment === 'Stable' ? 'var(--text-primary)' : 'var(--text-muted)'
                        }} />
                        {row.sentiment}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* â”€â”€ CITY DEEP-DIVE SECTIONS â”€â”€ */}
        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', color: 'var(--text-primary)', marginBottom: '32px' }}>City Intelligence</h2>

        {mockCities.map(city => (
          <div key={city.id} id={`city-${city.id}`} style={{ scrollMarginTop: '100px' }}>
            <CityDeepDive city={city} />
          </div>
        ))}

        {/* â”€â”€ FAQ SECTION â”€â”€ */}
        <div style={{ maxWidth: '800px', margin: '80px auto 60px' }}>
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', color: 'var(--text-primary)', marginBottom: '32px' }}>Frequently Asked Questions</h2>
          {FAQS.map(faq => <FAQItem key={faq.q} q={faq.q} a={faq.a} />)}
        </div>
      </div>
    </main>
  );
}
