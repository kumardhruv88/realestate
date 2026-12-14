import 'server-only';
import { CATALOGUE, formatInr, operatingCities } from '../voice/catalogue';
import { OTHER_INDIAN_PLACES, propertyDocument } from '../voice/semantic-docs';
import { geminiKeys, isKeyError, isQuotaError } from './gemini';
import INDEX from './catalogue-embeddings.json';

/**
 * Semantic search over the catalogue — the queries structured filters can't
 * express. Listing vectors are built ahead of time (`npm run embeddings`) and
 * committed, so a cold serverless start pays only for embedding the caller's
 * words (~150 ms). A listing whose text changed since the index was built is
 * re-embedded in memory on first use, so a stale index degrades, never breaks.
 */

const MODEL = 'gemini-embedding-001';
const DIMS = 768;
/**
 * Below this the "match" is noise. gemini-embedding-001 at 768 dims puts
 * relevant property queries at ~0.59+ and off-topic ones (weather, a dentist)
 * at ~0.54 or below.
 */
const MIN_SIMILARITY = 0.56;

type Indexed = { id: string; document: string; vector: number[] };
const built = (INDEX as { projects: Indexed[] }).projects ?? [];
const vectors = new Map<string, number[]>();
const queryCache = new Map<string, number[]>();

const unit = (v: number[]) => {
  const mag = Math.sqrt(v.reduce((n, x) => n + x * x, 0)) || 1;
  return v.map((x) => x / mag);
};
const dot = (a: number[], b: number[]) => a.reduce((n, x, i) => n + x * (b[i] ?? 0), 0);

async function embed(texts: string[], taskType: 'RETRIEVAL_QUERY' | 'RETRIEVAL_DOCUMENT'): Promise<number[][] | null> {
  const { GoogleGenAI } = await import('@google/genai');
  for (const apiKey of geminiKeys()) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const out: number[][] = [];
      for (let i = 0; i < texts.length; i += 100) {
        const res = await ai.models.embedContent({
          model: MODEL,
          contents: texts.slice(i, i + 100),
          config: { taskType, outputDimensionality: DIMS, httpOptions: { timeout: 8000, retryOptions: { attempts: 1 } } },
        });
        out.push(...(res.embeddings ?? []).map((e) => unit(e.values ?? [])));
      }
      if (out.length === texts.length && out.every((v) => v.length)) return out;
    } catch (err) {
      const m = err instanceof Error ? err.message : String(err);
      if (!isQuotaError(m) && !isKeyError(m)) return null;
    }
  }
  return null;
}

async function listingVectors(): Promise<Map<string, number[]> | null> {
  if (vectors.size === CATALOGUE.length) return vectors;
  const stale: { id: string; doc: string }[] = [];
  for (const p of CATALOGUE) {
    const doc = propertyDocument(p);
    const hit = built.find((b) => b.id === p.id && b.document === doc);
    if (hit) vectors.set(p.id, hit.vector);
    else stale.push({ id: p.id, doc });
  }
  if (stale.length) {
    const fresh = await embed(stale.map((s) => s.doc), 'RETRIEVAL_DOCUMENT');
    if (!fresh) return vectors.size ? vectors : null;
    stale.forEach((s, i) => vectors.set(s.id, fresh[i]));
  }
  return vectors;
}

/** A place the caller named that we have no listings in — answered honestly, never "substituted". */
const SERVED = CATALOGUE.map((p) => `${p.city} ${p.location}`.toLowerCase()).join(' | ');
const UNSERVED = OTHER_INDIAN_PLACES.filter((p) => !SERVED.includes(p));

function unservedPlace(text: string): string | undefined {
  const t = ` ${text.toLowerCase()} `;
  return UNSERVED.find((p) => new RegExp(`[^a-z]${p}[^a-z]`).test(t));
}

const CITY_WORDS: Record<string, string[]> = {
  'delhi ncr': ['delhi', 'ncr', 'noida', 'gurgaon', 'gurugram', 'ghaziabad', 'faridabad', 'dwarka'],
  bangalore: ['bangalore', 'bengaluru'],
  mumbai: ['mumbai', 'bombay', 'thane'],
  chennai: ['chennai', 'madras'],
  hyderabad: ['hyderabad', 'secunderabad'],
  kolkata: ['kolkata', 'calcutta'],
};

/** Served cities the caller named: results must stay inside them. */
function namedCities(text: string): string[] {
  const t = ` ${text.toLowerCase()} `;
  return operatingCities().filter((city) => {
    const words = CITY_WORDS[city.toLowerCase()] ?? [city.toLowerCase()];
    return words.some((w) => new RegExp(`[^a-z]${w}[^a-z]`).test(t));
  });
}

export async function findByDescription(description: string, excludeIds: string[] = []) {
  const text = description.trim().slice(0, 400);
  if (!text) return { error: 'description is required' };

  const outside = unservedPlace(text);
  if (outside) {
    return {
      matchCount: 0,
      outOfArea: outside,
      guidance:
        `The caller named ${outside}, where there are no listings. Say so plainly, do not offer anything as a ` +
        `substitute, mention the cities covered (${operatingCities().join(', ')}), and offer the current market rate ` +
        `there via Google Search.`,
      results: [],
    };
  }

  const key = text.toLowerCase();
  let q = queryCache.get(key);
  if (!q) {
    const [vec] = (await embed([text], 'RETRIEVAL_QUERY')) ?? [];
    if (!vec) {
      return { error: 'Semantic search is unavailable right now.', guidance: 'Use search_properties with whatever filters you have.' };
    }
    q = vec;
    if (queryCache.size > 300) queryCache.clear();
    queryCache.set(key, q);
  }

  const index = await listingVectors();
  if (!index) return { error: 'Semantic index unavailable.', guidance: 'Use search_properties instead.' };

  // Meaning can't tell Pune from Kolkata: geography is a filter, never a similarity.
  const cities = namedCities(text);
  const hits = CATALOGUE.filter((p) => !excludeIds.includes(p.id) && index.has(p.id) && (!cities.length || cities.includes(p.city)))
    .map((p) => ({ p, similarity: Number(dot(q!, index.get(p.id)!).toFixed(4)) }))
    .sort((a, b) => b.similarity - a.similarity)
    .filter((h) => h.similarity >= MIN_SIMILARITY)
    .slice(0, 3);

  if (!hits.length) {
    return {
      matchCount: 0,
      ...(cities.length ? { searchedCities: cities } : {}),
      guidance:
        'Nothing in the catalogue matches that description well. Say so honestly and ask a concrete question — ' +
        'city, budget or BHK — rather than guessing.',
      results: [],
    };
  }

  return {
    matchCount: hits.length,
    guidance:
      'Matched on meaning, not filters: confirm budget and BHK before recommending. Recommend the top one with the ' +
      'reason it fits their words. Quote only numbers returned here.',
    results: hits.map(({ p, similarity }) => ({
      propertyId: p.id,
      name: p.title,
      similarity,
      location: p.location.includes(p.city) ? p.location : `${p.location}, ${p.city}`,
      type: p.type,
      bhk: p.bhk,
      price: formatInr(p.price),
      status: p.status,
      nearby: (p.nearbyPlaces ?? []).slice(0, 3).map((n) => `${n.name} ${n.distance}`),
      amenities: p.amenities.slice(0, 5),
    })),
  };
}
