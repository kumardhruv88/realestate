import { NextResponse } from 'next/server';
import { FAST_HTTP, TEXT_MODELS, rateLimit, withTextModel } from '../../lib/server/gemini';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Fastest first: Elena is holding the line while this runs. */
const SEARCH_MODELS = [...TEXT_MODELS].reverse();

/**
 * Last-resort reference figures, used only when the live search fails. Marked
 * as such in the response so Elena never passes them off as today's rate.
 */
const REFERENCE: Record<string, { flatPsf: string; plot: string; trend: string }> = {
  noida: { flatPsf: '₹7,500 – ₹12,000 / sq ft', plot: '₹55,000 – ₹1,20,000 / sq yard (authority plots)', trend: 'Strong rise since 2023 on Jewar airport and expressway demand' },
  'greater noida': { flatPsf: '₹5,500 – ₹8,500 / sq ft', plot: '₹30,000 – ₹65,000 / sq yard', trend: 'Rising with Jewar airport and Yamuna Expressway' },
  gurgaon: { flatPsf: '₹11,000 – ₹22,000 / sq ft', plot: '₹1,50,000 – ₹3,50,000 / sq yard', trend: 'Luxury-led growth on Dwarka Expressway and Golf Course Extension' },
  delhi: { flatPsf: '₹12,000 – ₹30,000 / sq ft', plot: 'Varies widely by colony category', trend: 'Stable, redevelopment-led' },
  mumbai: { flatPsf: '₹20,000 – ₹60,000 / sq ft', plot: 'Rarely sold as plots in the city', trend: 'Steady; suburbs and Thane growing faster' },
  bangalore: { flatPsf: '₹7,000 – ₹14,000 / sq ft', plot: '₹4,000 – ₹12,000 / sq ft (BDA/BMRDA layouts)', trend: 'IT-corridor demand strong in Whitefield and Sarjapur' },
  pune: { flatPsf: '₹6,500 – ₹12,000 / sq ft', plot: '₹3,000 – ₹9,000 / sq ft', trend: 'Hinjewadi and Kharadi growing on IT demand' },
  hyderabad: { flatPsf: '₹6,500 – ₹13,000 / sq ft', plot: '₹40,000 – ₹1,20,000 / sq yard (west corridor)', trend: 'West Hyderabad leading on IT growth' },
  chennai: { flatPsf: '₹6,000 – ₹12,000 / sq ft', plot: '₹4,000 – ₹15,000 / sq ft', trend: 'OMR and GST Road steady' },
};

function referenceFor(city: string) {
  const c = city.toLowerCase().replace('gurugram', 'gurgaon').replace('bengaluru', 'bangalore');
  const key = Object.keys(REFERENCE).find((k) => c.includes(k));
  return key ? { city: key, ...REFERENCE[key] } : undefined;
}

/** Live answers per place, for 12 h: rates don't move by the hour and every lookup costs a request. */
const CACHE = new Map<string, { at: number; body: Record<string, unknown> }>();
const CACHE_MS = 12 * 60 * 60 * 1000;

function extractJson(text: string): Record<string, unknown> | undefined {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return undefined;
  try {
    return JSON.parse(m[0]);
  } catch {
    return undefined;
  }
}

export async function POST(req: Request) {
  if (!rateLimit(req, 'market', 40, 10 * 60 * 1000)) {
    return NextResponse.json({ error: 'Too many lookups. Try again shortly.' }, { status: 429 });
  }
  const body = (await req.json().catch(() => ({}))) as { city?: string; locality?: string; propertyType?: string };
  const city = (body.city ?? '').toString().slice(0, 80).trim();
  const locality = (body.locality ?? '').toString().slice(0, 80).trim();
  const kind = (body.propertyType ?? 'apartment').toString().slice(0, 30);
  if (!city) return NextResponse.json({ error: 'city is required' }, { status: 400 });

  const place = locality ? `${locality}, ${city}` : city;
  const isLand = /plot|land/.test(kind);
  const prompt =
    `Search the web for the CURRENT (${new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' })}) ` +
    `real-estate market rate for ${isLand ? 'residential plots / land' : `${kind}s`} in ${place}, India. ` +
    `Prefer recent figures from property portals (99acres, MagicBricks, Housing.com, NoBroker), circle rates and news. ` +
    `Reply with ONLY a JSON object, no prose: {"place": string, "propertyType": string, ` +
    `"rateRange": string (Indian format, e.g. "₹7,500 – ₹9,200 per sq ft"${isLand ? ' or per sq yard' : ''}), ` +
    `"circleRate": string or null, "yoyTrend": string or null (e.g. "+12% in the last year"), ` +
    `"drivers": string[] (max 3 short reasons), "typical2bhk": string or null (total price range), ` +
    `"asOf": string (month and year of the freshest source), "confidence": "high"|"medium"|"low"}`;

  const cacheKey = `${place.toLowerCase()}|${isLand ? 'land' : kind}`;
  const cached = CACHE.get(cacheKey);
  if (cached && Date.now() - cached.at < CACHE_MS) return NextResponse.json({ ...cached.body, cached: true });

  const found = await withTextModel(async (ai, model) => {
    const res = await ai.models.generateContent({
      model,
      contents: prompt,
      config: { tools: [{ googleSearch: {} }], temperature: 0.2, httpOptions: { ...FAST_HTTP, timeout: 9_000 } },
    });
    const data = extractJson(res.text ?? '');
    if (!data) throw new Error('No JSON in grounded response');
    const sources = (res.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [])
      .map((c) => c.web?.title || c.web?.uri)
      .filter(Boolean)
      .slice(0, 4);
    return { data, sources };
  }, SEARCH_MODELS);

  if (found.value) {
    const live = {
      live: true,
      ...found.value.data,
      sources: found.value.sources,
      guidance:
        'These are live web estimates. Quote the range, mention it varies by project, floor and exact location, ' +
        'and offer to note their requirement. Never present it as a price for a specific unit.',
    };
    if (CACHE.size > 500) CACHE.clear();
    CACHE.set(cacheKey, { at: Date.now(), body: live });
    return NextResponse.json(live);
  }
  const lastError = found.error ?? '';

  const ref = referenceFor(`${locality} ${city}`);
  return NextResponse.json({
    live: false,
    place,
    ...(ref
      ? { rateRange: isLand ? ref.plot : ref.flatPsf, trend: ref.trend }
      : { rateRange: null }),
    note: `Server-side live lookup unavailable (${/quota|429/i.test(lastError) ? 'search quota' : lastError.slice(0, 80) || 'no key'}).`,
    guidance:
      'This is NOT a live rate. Use your Google Search tool now for the current rate in this place and quote what ' +
      'you find as a range. ' +
      (ref
        ? 'If search gives nothing usable, quote this indicative reference range loosely and say it is indicative.'
        : 'If search gives nothing usable, do not guess — offer to send current rates on WhatsApp.'),
  });
}
