import 'server-only';

/**
 * Server-side Gemini key(s). GEMINI_API_KEY is the real home for it.
 * NEXT_PUBLIC_GEMINI_API_KEY is read only as a migration fallback so an
 * existing deployment keeps working — nothing in the browser reads it any more.
 * GEMINI_API_KEYS (comma-separated) adds spare keys for free-tier quota.
 */
export function geminiKeys(): string[] {
  const list = [
    process.env.GEMINI_API_KEY,
    ...(process.env.GEMINI_API_KEYS ?? '').split(','),
    process.env.NEXT_PUBLIC_GEMINI_API_KEY,
  ]
    .map((k) => k?.trim())
    .filter((k): k is string => Boolean(k));
  return Array.from(new Set(list));
}

export function isQuotaError(message: string) {
  return /quota|RESOURCE_EXHAUSTED|429/i.test(message);
}

export function isKeyError(message: string) {
  return /API key not valid|API_KEY_INVALID|UNAUTHENTICATED|401|PERMISSION_DENIED|403/i.test(message);
}

/** Tiny fixed-window limiter. Per instance only — a speed bump, not a wall. */
const hits = new Map<string, { n: number; reset: number }>();
export function rateLimit(req: Request, bucket: string, max: number, windowMs: number): boolean {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const cur = hits.get(key);
  if (!cur || cur.reset < now) {
    hits.set(key, { n: 1, reset: now + windowMs });
    return true;
  }
  cur.n += 1;
  return cur.n <= max;
}

/**
 * Text models, best first. On the free tier quota is counted per model per
 * day (as little as 20 requests), so a 429 on one model is a reason to try the
 * next, not to give up. Verified against an AI Studio key (2026-12):
 * gemini-2.5-flash and -lite are retired for new keys.
 */
export const TEXT_MODELS = [
  'gemini-3-flash-preview',
  'gemini-flash-latest',
  'gemini-3.1-flash-lite-preview',
  'gemini-flash-lite-latest',
];

export function isRetiredModel(message: string) {
  return /no longer available|not found|404|not supported/i.test(message);
}

/**
 * Runs `attempt` over every key × model until one succeeds. A rejected key
 * skips to the next key; quota, a retired model or a timeout skips to the next
 * model. Returns undefined (with the last error) when everything failed, so
 * callers can fall back instead of throwing at a voice call.
 */
export async function withTextModel<T>(
  attempt: (ai: import('@google/genai').GoogleGenAI, model: string) => Promise<T | undefined>,
  models: string[] = TEXT_MODELS,
): Promise<{ value?: T; model?: string; error?: string }> {
  const { GoogleGenAI } = await import('@google/genai');
  let error = 'GEMINI_API_KEY is not set';
  for (const apiKey of geminiKeys()) {
    const ai = new GoogleGenAI({ apiKey });
    for (const model of models) {
      try {
        const value = await attempt(ai, model);
        if (value !== undefined) return { value, model };
        error = `${model} returned nothing`;
      } catch (err) {
        error = err instanceof Error ? err.message : String(err);
        if (isKeyError(error) && !isQuotaError(error)) break;
      }
    }
  }
  return { error };
}

/** Per-attempt limits for text calls: no silent multi-minute SDK retries behind a live call. */
export const FAST_HTTP = { timeout: 20_000, retryOptions: { attempts: 1 } };
