import { mockProperties } from '../mockData';
import type { Property } from '../types';

/**
 * The inventory Elena is allowed to quote. Everything she says about a
 * specific listing must come out of here — the prompt carries a compact index,
 * and the tools return the full sheet when a caller asks for detail.
 */
export const CATALOGUE: Property[] = mockProperties;

export function getProperty(id: string): Property | undefined {
  return CATALOGUE.find((p) => p.id === id);
}

/** ₹ in the Indian way: "₹85 Lakh", "₹1.2 Crore". */
export function formatInr(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '—';
  if (n >= 1e7) {
    const cr = n / 1e7;
    return `₹${cr >= 10 ? cr.toFixed(0) : cr.toFixed(2).replace(/\.?0+$/, '')} Crore`;
  }
  const l = n / 1e5;
  return `₹${l >= 10 ? l.toFixed(0) : l.toFixed(1).replace(/\.0$/, '')} Lakh`;
}

/** City aliases a caller might use, mapped to the catalogue's city names. */
const CITY_ALIASES: Record<string, string[]> = {
  'delhi ncr': ['delhi', 'ncr', 'noida', 'gurgaon', 'gurugram', 'ghaziabad', 'faridabad', 'greater noida', 'dwarka'],
  bangalore: ['bengaluru', 'blr'],
  mumbai: ['bombay', 'thane', 'navi mumbai'],
  chennai: ['madras'],
  hyderabad: ['hyd', 'secunderabad'],
  pune: [],
};

export function operatingCities(): string[] {
  return Array.from(new Set(CATALOGUE.map((p) => p.city)));
}

export function cityMatches(p: Property, wanted: string): boolean {
  const w = wanted.toLowerCase().trim();
  if (!w) return false;
  const hay = `${p.city} ${p.location}`.toLowerCase();
  if (hay.includes(w)) return true;
  const city = p.city.toLowerCase();
  const aliases = CITY_ALIASES[city] ?? [];
  if (!aliases.includes(w)) return false;
  // Inside Delhi NCR a sub-city is specific: "Noida" must not match a Gurgaon
  // listing just because both sit in the NCR. Elsewhere an alias is the city.
  if (city === 'delhi ncr' && !['delhi', 'ncr'].includes(w)) {
    const loc = p.location.toLowerCase();
    return loc.includes(w) || (w === 'gurugram' && loc.includes('gurgaon'));
  }
  return true;
}

const GENERIC_PLACE_WORDS = new Set(['sector', 'phase', 'road', 'near', 'the', 'and', 'area', 'block', 'east', 'west']);

export function locationMatches(p: Property, raw: string): boolean {
  const l = raw.toLowerCase().trim();
  const hay = `${p.location} ${p.title}`.toLowerCase();
  if (!l) return false;
  if (hay.includes(l)) return true;
  // "Sector 63" must not match "Sector 76".
  const numbers = l.match(/\d+[a-z]?/g);
  if (numbers?.length) return numbers.some((n) => new RegExp(`\\b${n}\\b`).test(hay));
  return l.split(/\s+/).filter((t) => t.length > 2 && !GENERIC_PLACE_WORDS.has(t)).some((t) => hay.includes(t));
}

const TYPE_MAP: Record<string, Property['type']> = {
  apartment: 'Apartment',
  villa: 'Villa',
  plot: 'Plot',
  independent_house: 'Independent House',
  commercial: 'Commercial',
};

export interface SearchArgs {
  cities?: string[];
  locations?: string[];
  budgetMinInr?: number;
  budgetMaxInr?: number;
  bedrooms?: number[];
  propertyType?: string;
  status?: string;
  excludeIds?: string[];
}

/** Ranks every listing against the caller's requirement, with reasons. */
export function scoreProperty(p: Property, a: SearchArgs) {
  const reasons: string[] = [];
  const caveats: string[] = [];
  let score = 0;

  if (a.cities?.length) {
    if (a.cities.some((c) => cityMatches(p, c))) {
      score += 40;
      reasons.push(`In ${p.location}.`);
    } else {
      score -= 60;
      caveats.push(`Caller wants ${a.cities.join('/')}; this is in ${p.location}.`);
    }
  }

  if (a.locations?.length) {
    if (a.locations.some((l) => locationMatches(p, l))) {
      score += 25;
      reasons.push(`Locality match: ${p.location}.`);
    } else {
      score -= 10;
      caveats.push(`Not in ${a.locations.join('/')} — it is in ${p.location}.`);
    }
  }

  if (a.budgetMinInr != null || a.budgetMaxInr != null) {
    const lo = a.budgetMinInr ?? 0;
    const hi = a.budgetMaxInr ?? Number.MAX_SAFE_INTEGER;
    // Buyers routinely stretch ~12% over a stated ceiling.
    if (p.price <= hi * 1.12 && p.price >= lo * 0.85) {
      score += 45;
      const target = a.budgetMaxInr ?? lo;
      score += Math.round(20 * (1 - Math.min(1, Math.abs(p.price - target) / Math.max(target, 1))));
      reasons.push(`${p.priceLabel} fits the budget${p.price > hi ? ' (slight stretch)' : ''}.`);
    } else {
      score -= 40;
      caveats.push(p.price > hi ? `${p.priceLabel} is above budget.` : `${p.priceLabel} is below the caller's range.`);
    }
  }

  if (a.bedrooms?.length) {
    if (a.bedrooms.includes(p.bhk)) {
      score += 25;
      reasons.push(`${p.bhk}BHK, ${p.area.toLocaleString('en-IN')} sq ft.`);
    } else {
      score -= 15;
      caveats.push(`This is a ${p.bhk}BHK, not ${a.bedrooms.join('/')}BHK.`);
    }
  }

  if (a.propertyType && a.propertyType !== 'unknown') {
    const want = TYPE_MAP[a.propertyType];
    if (want && p.type === want) {
      score += 15;
    } else if (want) {
      score -= 25;
      caveats.push(`Caller wants ${a.propertyType}; this is ${p.type}.`);
    }
  }

  if (a.status && p.status.toLowerCase().includes(a.status.toLowerCase().replace(/_/g, ' '))) score += 10;

  return { score, reasons, caveats };
}

export function searchCatalogue(a: SearchArgs) {
  const exclude = new Set(a.excludeIds ?? []);
  const ranked = CATALOGUE.filter((p) => !exclude.has(p.id))
    .map((p) => ({ p, ...scoreProperty(p, a) }))
    .sort((x, y) => y.score - x.score);
  const matches = ranked.filter((r) => r.score > 0);
  return { ranked, matches };
}

/** 24-month price movement from the listing's own history, as a percentage. */
export function priceTrend(p: Property): string | undefined {
  const h = p.priceHistory;
  if (!h?.length || h.length < 2) return undefined;
  const first = h[0].price;
  const last = h[h.length - 1].price;
  if (!first) return undefined;
  const pct = ((last - first) / first) * 100;
  return `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}% per sq ft over ${h[0].month} – ${h[h.length - 1].month}`;
}

/** Compact one-line-per-listing index that goes into the system instruction. */
export function catalogueAsPromptContext(): string {
  return CATALOGUE.map(
    (p) =>
      `- [${p.id}] ${p.title} — ${p.location} (${p.city}) · ${p.bhk}BHK ${p.type} · ${p.area} sq ft · ` +
      `${p.priceLabel} (₹${p.pricePerSqft.toLocaleString('en-IN')}/sq ft) · ${p.status} · by ${p.builder}`,
  ).join('\n');
}

/**
 * What Elena knows up front: coverage, not inventory. Listing every one of the
 * catalogue's rows in the system prompt cost ~8k tokens on every turn of every
 * call; this costs a few hundred, and she quotes specifics only from
 * search_properties / get_property_details results anyway.
 */
export function catalogueCoverage(): string {
  const byCity = new Map<string, Property[]>();
  for (const p of CATALOGUE) byCity.set(p.city, [...(byCity.get(p.city) ?? []), p]);
  return [...byCity.entries()]
    .map(([city, list]) => {
      const prices = list.map((p) => p.price);
      const bhks = Array.from(new Set(list.map((p) => p.bhk).filter(Boolean))).sort((a, b) => a - b);
      const types = Array.from(new Set(list.map((p) => p.type)));
      const localities = Array.from(new Set(list.map((p) => p.location.split(',')[0].trim()))).slice(0, 6);
      return (
        `- ${city}: ${list.length} listings · ${formatInr(Math.min(...prices))}–${formatInr(Math.max(...prices))} · ` +
        `${bhks.length ? `${bhks[0]}–${bhks[bhks.length - 1]} BHK · ` : ''}${types.join('/')} · e.g. ${localities.join(', ')}`
      );
    })
    .join('\n');
}
