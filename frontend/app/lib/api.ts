const BASE = process.env.NEXT_PUBLIC_API_URL 
  ?? "http://localhost:8001"

// Generic fetch with error handling + timeout
async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  timeoutMs = 8000
): Promise<T> {
  const controller = new AbortController()
  const id = setTimeout(() => controller.abort(), timeoutMs)
  
  try {
    const res = await fetch(`${BASE}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...options.headers
      }
    })
    
    clearTimeout(id)
    
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail ?? `API error ${res.status}`)
    }
    
    return res.json()
  } catch (e: any) {
    clearTimeout(id)
    if (e.name === "AbortError") {
      throw new Error("Request timed out")
    }
    throw e
  }
}

import { mockProperties, mockCities, mockMarketTrends, mockPriceTrends } from './mockData';

export const api = {
  
  properties: {
    search: async (params: Record<string, any>) => {
      let filtered = [...mockProperties];
      if (params.city) {
        filtered = filtered.filter(p => p.city.toLowerCase().includes(params.city.toLowerCase()));
      }
      if (params.bhk) {
        filtered = filtered.filter(p => p.bhk === parseInt(params.bhk));
      }
      return { properties: filtered, total: filtered.length };
    },
    getById: async (id: string) => {
      const prop = mockProperties.find(p => p.id === id);
      if (!prop) throw new Error("Not found");
      return prop;
    },
    getFeatured: async () => ({ properties: mockProperties.slice(0, 6) }),
    getSimilar: async (id: string, city: string) => ({
      properties: mockProperties.filter(p => p.city === city && p.id !== id).slice(0, 4)
    }),
  },
  
  market: {
    overview: async (city: string) => {
      const cityData = mockCities.find(c => c.name.toLowerCase().includes(city.toLowerCase())) || mockCities[0];
      return {
        city: cityData.name,
        avgPSF: cityData.avgPricePSF.toLocaleString('en-IN'),
        psfChange: cityData.trending ? '+12.4%' : '-2.1%',
        listings: cityData.propertyCount.toLocaleString('en-IN'),
        listingsChange: '+5.2%',
        launches: '142',
        launchesChange: '+18.1%',
        dom: '42',
        domChange: '-4.5%'
      };
    },
    trends: async (city: string, months = 24) => {
      return mockPriceTrends;
    },
    topAreas: async (city: string) => {
      return {
        areas: [
          { name: "Sector 150", appreciation: 18.5 },
          { name: "Whitefield", appreciation: 15.2 },
          { name: "Gachibowli", appreciation: 14.8 },
          { name: "Koregaon Park", appreciation: 12.4 },
          { name: "Bandra West", appreciation: 10.1 }
        ],
        heatData: Array.from({ length: 64 }, () => Math.random())
      };
    },
    newLaunches: async (city: string) => {
      return mockProperties.filter(p => p.status === 'New Launch' || p.status === 'Under Construction').slice(0, 5);
    }
  },
  
  leads: {
    // Real CRM, backed by the FastAPI service. Voice calls write here via
    // /api/leads/voice-call; the booking form via /book-appointment.
    getAll: async (params?: Record<string, any>) =>
      apiFetch<{ leads: any[]; total: number }>(
        `/api/leads/${params ? `?${new URLSearchParams(params).toString()}` : ''}`,
        {},
        20000,
      ),
    create: async (lead: Record<string, any>) =>
      apiFetch<{ lead: any }>(`/api/leads/`, { method: 'POST', body: JSON.stringify(lead) }),
    update: async (id: string, update: Record<string, any>) =>
      apiFetch<any>(`/api/leads/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(update) }),
    bookAppointment: async (booking: Record<string, any>) =>
      apiFetch<{ success: boolean; error?: string }>(`/api/leads/book-appointment`, {
        method: 'POST',
        body: JSON.stringify(booking),
      }, 20000),
    getSummary: async () => apiFetch<any>(`/api/leads/stats/summary`, {}, 20000),
    getCities: async () => mockCities,
  },
  
  knowledge: {
    getArticles: async (category?: string) => ({ articles: [] }),
    cityGuide: async (city: string) => ({})
  }
};
