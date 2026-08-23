import HeroSection from './components/home/HeroSection';
import StatsBar from './components/home/StatsBar';
import MarqueeTicker from './components/home/MarqueeTicker';
import FeaturedProperties from './components/home/FeaturedProperties';
import ElenaIntro from './components/home/ElenaIntro';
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
      {/* Â§ 01 â€” HERO */}
      <HeroSection />

      {/* Â§ 02 â€” STATS */}
      <StatsBar />

      {/* Â§ 03 â€” TICKER */}
      <MarqueeTicker />

      {/* Â§ 04 â€” FEATURED PROPERTIES */}
      <FeaturedProperties properties={featured} />

      {/* Â§ 05 â€” ELENA INTRO */}
      <ElenaIntro />

      {/* Â§ 06 â€” HOW IT WORKS */}
      <HowItWorks />

      {/* Â§ 07 â€” CITY GRID */}
      <CityGrid />

      {/* Â§ 08 â€” MARKET SNAPSHOT */}
      <MarketSnapshot />

      {/* Â§ 09 â€” TESTIMONIALS */}
      <TestimonialsSection />

      {/* Â§ 10 â€” REGISTER CTA */}
      <RegisterCTA />
    </>
  );
}
