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
