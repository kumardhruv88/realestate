import { GoogleGenAI } from '@google/genai';
import { NextResponse } from 'next/server';
import { DEFAULT_VOICE, VOICES } from '../../lib/voice/agent-prompt';
import { LIVE_MODELS, buildLiveConfig } from '../../lib/voice/live-config';
import { geminiKeys, isKeyError, isQuotaError, rateLimit } from '../../lib/server/gemini';
import type { OpeningLanguage } from '../../lib/voice/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VALID_VOICES = new Set<string>(VOICES.map((v) => v.id));
const LANGS = new Set<OpeningLanguage>(['hindi', 'hinglish', 'english']);

/**
 * Mints a short-lived, single-use token the browser uses to open its own
 * WebSocket straight to the Live API. The whole session config — prompt,
 * tools, voice, VAD — is baked into the token and is authoritative, so the
 * browser receives a credential for exactly one Elena conversation and can't
 * rewrite her instructions. The real API key never leaves the server.
 */
export async function POST(req: Request) {
  if (!rateLimit(req, 'live-token', 20, 10 * 60 * 1000)) {
    return NextResponse.json({ error: 'Too many calls started from this address. Try again in a few minutes.' }, { status: 429 });
  }

  const keys = geminiKeys();
  if (!keys.length) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY is not set on the server. Add it to .env.local (or Vercel env vars) and restart.' },
      { status: 503 },
    );
  }

  const raw = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const str = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);
  const voice = typeof raw.voice === 'string' && VALID_VOICES.has(raw.voice) ? raw.voice : DEFAULT_VOICE;
  const openingLanguage = LANGS.has(raw.openingLanguage as OpeningLanguage) ? (raw.openingLanguage as OpeningLanguage) : 'hinglish';

  const config = buildLiveConfig({
    voice,
    openingLanguage,
    customerName: str(raw.customerName, 80),
    scenarioOverride: str(raw.scenarioOverride, 1500),
    resumeHandle: str(raw.resumeHandle, 2000),
  });

  let lastError = 'unknown error';
  for (const apiKey of keys) {
    const ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: 'v1alpha' } });
    for (const model of LIVE_MODELS) {
      try {
        const now = Date.now();
        const token = await ai.authTokens.create({
          config: {
            uses: 1, // a leaked token can't be replayed into a second call
            expireTime: new Date(now + 30 * 60 * 1000).toISOString(),
            newSessionExpireTime: new Date(now + 2 * 60 * 1000).toISOString(),
            liveConnectConstraints: { model, config },
          },
        });
        if (!token.name) throw new Error('Token response contained no name');
        return NextResponse.json({ token: token.name, model, voice });
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
        // A bad key or spent quota is the key's problem: move to the next key.
        if (isKeyError(lastError) || isQuotaError(lastError)) break;
        // Anything else (model not found for this key) — try the next model.
      }
    }
  }

  const quota = isQuotaError(lastError);
  const badKey = isKeyError(lastError);
  return NextResponse.json(
    {
      error: badKey
        ? 'The Gemini API key was rejected. Create a new key at https://aistudio.google.com/apikey and set GEMINI_API_KEY.'
        : quota
          ? 'Every configured Gemini key is out of quota. The free tier resets daily.'
          : `Could not start a Gemini Live session: ${lastError.slice(0, 300)}`,
    },
    { status: badKey ? 401 : quota ? 429 : 502 },
  );
}
