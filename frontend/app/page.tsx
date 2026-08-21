import HeroSection from './components/home/HeroSection';
import StatsBar from './components/home/StatsBar';
import MarqueeTicker from './components/home/MarqueeTicker';
import FeaturedProperties from './components/home/FeaturedProperties';
import NainaIntro from './components/home/NainaIntro';
import HowItWorks from './components/home/HowItWorks';
import CityGrid from './components/home/CityGrid';
import MarketSnapshot from './components/home/MarketSnapshot';
import TestimonialsSection from './components/home/TestimonialsSection';
import RegisterCTA from './components/home/RegisterCTA';
import { api } from './lib/api';
import { Property } from './lib/types';

export default async function HomePage() {
  let featured: Property[] = [];
  
  try {
    const data = await api.properties.search({ limit: 3 });
    featured = data.properties || [];
  } catch {
    featured = []; // fallback to mock inside component
  }

  return (
    <>
      {/* § 01 — HERO */}
      <HeroSection />

      {/* § 02 — STATS */}
      <StatsBar />

      {/* § 03 — TICKER */}
      <MarqueeTicker />

      {/* § 04 — FEATURED PROPERTIES */}
      <FeaturedProperties properties={featured} />

      {/* § 05 — NAINA INTRO */}
      <NainaIntro />

      {/* § 06 — HOW IT WORKS */}
      <HowItWorks />

      {/* § 07 — CITY GRID */}
      <CityGrid />

      {/* § 08 — MARKET SNAPSHOT */}
      <MarketSnapshot />

      {/* § 09 — TESTIMONIALS */}
      <TestimonialsSection />

      {/* § 10 — REGISTER CTA */}
      <RegisterCTA />
    </>
  );
}
