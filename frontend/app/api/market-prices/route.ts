import { GoogleGenAI } from '@google/genai';
import { NextResponse } from 'next/server';
import { geminiKeys, isKeyError, isQuotaError, rateLimit } from '../../lib/server/gemini';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Models for the grounded lookup, fastest first. */
const SEARCH_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite'];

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

  let lastError = '';
  for (const apiKey of geminiKeys()) {
    const ai = new GoogleGenAI({ apiKey });
    for (const model of SEARCH_MODELS) {
      try {
        const res = await ai.models.generateContent({
          model,
          contents: prompt,
          config: { tools: [{ googleSearch: {} }], temperature: 0.2 },
        });
        const data = extractJson(res.text ?? '');
        if (!data) throw new Error('No JSON in grounded response');
        const sources = (res.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [])
          .map((c) => c.web?.title || c.web?.uri)
          .filter(Boolean)
          .slice(0, 4);
        return NextResponse.json({
          live: true,
          ...data,
          sources,
          guidance:
            'These are live web estimates. Quote the range, mention it varies by project, floor and exact location, ' +
            'and offer to note their requirement. Never present it as a price for a specific unit.',
        });
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
        if (isKeyError(lastError) || isQuotaError(lastError)) break;
      }
    }
  }

  const ref = referenceFor(`${locality} ${city}`);
  return NextResponse.json({
    live: false,
    place,
    ...(ref
      ? { rateRange: isLand ? ref.plot : ref.flatPsf, trend: ref.trend }
      : { rateRange: null }),
    note: `Live lookup unavailable (${lastError.slice(0, 120) || 'no key'}).`,
    guidance: ref
      ? 'These are indicative reference ranges, NOT today\'s live rate. Say so, quote loosely, and offer to send current rates on WhatsApp.'
      : 'No figures available. Do not guess — offer to send current rates on WhatsApp and note the requirement.',
  });
}
