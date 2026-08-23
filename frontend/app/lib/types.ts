// â”€â”€â”€ Property â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export interface NearbyPlace {
  name: string;
  distance: string;
  icon: 'metro' | 'school' | 'hospital' | 'mall' | 'park' | 'airport';
}

export interface PricePoint {
  month: string;
  price: number;
}

export interface TourRoom {
  room: string;
  area_sqft: number;
  image: string;
  narration_hi: string;
  duration?: number; // ms â€” optional, defaults driven by narration length
}

export interface Property {
  id: string;
  broker?: { name: string; phone: string; email: string };
  title: string;
  location: string;
  city: string;
  price: number;
  priceLabel: string;
  pricePerSqft: number;
  area: number;
  bhk: number;
  type: 'Apartment' | 'Villa' | 'Plot' | 'Independent House' | 'Commercial';
  status: 'Ready to Move' | 'Under Construction' | 'New Launch';
  images: string[];
  image: string;
  floor: string;
  facing: string;
  parking: number;
  age: string;
  description: string;
  amenities: string[];
  nearbyPlaces: NearbyPlace[];
  priceHistory: PricePoint[];
  coordinates: { lat: number; lng: number };
  builder: string;
  rera: string;
  listedAt: string;
  verified: boolean;
  tourRooms?: TourRoom[];
  nriEligible?: boolean;
  intentScore?: number;
  source?: string;
}

// â”€â”€â”€ City â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export interface City {
  id: string;
  name: string;
  state: string;
  propertyCount: number;
  avgPricePSF: number;
  image: string;
  trending: boolean;
}

// â”€â”€â”€ Market â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export interface MarketTrend {
  id: string;
  title: string;
  value: string;
  change: string;
  changePositive: boolean;
  description: string;
  topAreas: string[];
}

// â”€â”€â”€ Testimonials â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export interface Testimonial {
  id: string;
  quote: string;
  name: string;
  location: string;
  propertyType: string;
}

// â”€â”€â”€ How It Works Step â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export interface HowItWorksStep {
  number: string;
  title: string;
  description: string;
}

// â”€â”€â”€ Filters â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export interface PropertyFilters {
  city: string;
  type: string;
  budgetMin: number;
  budgetMax: number;
  status: string;
  bhk: string;
  sortBy: 'price-asc' | 'price-desc' | 'newest' | 'area-asc';
}

// â”€â”€â”€ Intent Scoring â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export interface IntentSignal {
  budgetSpecified: boolean;
  locationSpecified: boolean;
  bhkSpecified: boolean;
  timelineUrgent: boolean;
  priceNegotiating: boolean;
  brokerContactRequested: boolean;
  appointmentRequested: boolean;
  returnVisitor: boolean;
  questionsAboutLoan: boolean;
  questionsAboutPossession: boolean;
}

export interface LeadScore {
  score: number;
  label: 'cold' | 'warm' | 'hot';
  color: string;
  signals: string[];
}

// â”€â”€â”€ Builder â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export interface Builder {
  name: string;
  rating: number;
  reraComplaints: number;
  avgDelayMonths: number;
  completedProjects: number;
  ongoingProjects: number;
  verdict: 'trusted' | 'caution' | 'avoid';
  verdictReason: string;
  positives: string[];
  concerns: string[];
}

// â”€â”€â”€ Knowledge Article â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export interface KnowledgeArticle {
  id: string;
  category: 'buying-guide' | 'legal-rera' | 'home-loans' | 'nri-buying' | 'glossary' | 'city-guides';
  title: string;
  preview: string;
  readTimeMin: number;
  content: string;
}

// â”€â”€â”€ Lead & Messages â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export interface DisplayProperty {
  id: string;
  index: number;
  title: string;
  price: number;
  priceLabel: string;
  locality: string;
  city: string;
  bhk: number;
  area: number;
  images: string[];
  image: string;
  broker?: { name: string; phone: string; email?: string };
  location?: string;
  builder?: string;
  rera?: string;
  status?: string;
  usp?: string;
  source?: string;
}

export interface Message {
  id: string;
  role: 'user' | 'elena';
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
  type?: 'text' | 'carousel' | 'appointment' | 'search-loading';
  properties?: any[]; // Replaced DisplayProperty[] with any[] to allow ConversationMessage to use Property[]
  searchQuery?: string;
  appointmentProperty?: Property;
  rating?: 'up' | 'down';
  isLoading?: boolean;
}

export interface Lead {
  id: string;
  user_name: string;
  user_phone: string;
  property_id: string;
  property_name: string;
  city: string;
  budget: number;
  intent_score: number;
  session_id: string;
  broker_name?: string;
  broker_phone?: string;
  status?: string;
  notes?: string;
}

export interface LeadInfo {
  name: string;
  phone: string;
  city: string;
}
