import { NextResponse } from 'next/server';
import { rateLimit } from '../../lib/server/gemini';
import { findByDescription } from '../../lib/server/semantic';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Elena's find_properties_by_description tool. Only the caller's words are embedded per request. */
export async function POST(req: Request) {
  if (!rateLimit(req, 'semantic', 40, 10 * 60 * 1000)) {
    return NextResponse.json({ error: 'Too many searches.', guidance: 'Use search_properties instead.' }, { status: 429 });
  }
  const body = (await req.json().catch(() => ({}))) as { description?: unknown; excludeIds?: unknown };
  const description = typeof body.description === 'string' ? body.description : '';
  const exclude = Array.isArray(body.excludeIds) ? body.excludeIds.filter((x): x is string => typeof x === 'string').slice(0, 50) : [];
  return NextResponse.json(await findByDescription(description, exclude));
}
