import { GoogleGenAI, Type } from '@google/genai';
import { NextResponse } from 'next/server';
import { geminiKeys, isKeyError, isQuotaError, rateLimit } from '../../../lib/server/gemini';
import { leadFields } from '../../../lib/voice/lead-fields';
import type { CallSummary, LeadRequirements, TranscriptTurn } from '../../../lib/voice/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SUMMARY_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite'];

const SCHEMA = {
  type: Type.OBJECT,
  properties: {
    headline: { type: Type.STRING },
    summary: { type: Type.STRING },
    languagesUsed: { type: Type.ARRAY, items: { type: Type.STRING } },
    qualification: {
      type: Type.OBJECT,
      properties: {
        score: { type: Type.NUMBER },
        band: { type: Type.STRING, enum: ['hot', 'warm', 'cold'] },
        reasoning: { type: Type.STRING },
      },
      required: ['score', 'band', 'reasoning'],
    },
    objections: { type: Type.ARRAY, items: { type: Type.STRING } },
    nextAction: { type: Type.STRING },
  },
  required: ['headline', 'summary', 'languagesUsed', 'qualification', 'objections', 'nextAction'],
};

/** Deterministic score from what was captured, used when the model is unavailable. */
function heuristic(req: LeadRequirements, turns: TranscriptTurn[]): CallSummary {
  const filled = leadFields(req).filter((f) => f.value).length;
  let score = filled * 5;
  if (req.phone) score += 15;
  if (req.siteVisitRequested) score += 25;
  if (req.budgetMaxInr) score += 10;
  if (req.timeline === 'immediate' || req.timeline === '1_3_months') score += 10;
  if (req.intent === 'not_interested') score = 5;
  score = Math.max(0, Math.min(100, score));
  const band = score >= 65 ? 'hot' : score >= 35 ? 'warm' : 'cold';
  return {
    headline: req.name ? `${req.name} — ${band} lead` : `Caller — ${band} lead`,
    summary: `${turns.length} turns. ${filled} of 14 lead fields captured.${req.siteVisitRequested ? ` Site visit requested (${req.siteVisitPreference ?? 'time TBC'}).` : ''}`,
    languagesUsed: [],
    qualification: { score, band, reasoning: 'Rule-based score (summary model unavailable): fields captured, contact, visit, budget, timeline.' },
    objections: [],
    nextAction: req.siteVisitRequested ? 'Broker to call and confirm the site visit.' : req.phone ? 'Call back with matching options.' : 'No contact captured — no follow-up possible.',
  };
}

export async function POST(req: Request) {
  if (!rateLimit(req, 'summary', 30, 10 * 60 * 1000)) {
    return NextResponse.json({ error: 'Too many requests.' }, { status: 429 });
  }
  const body = (await req.json().catch(() => ({}))) as { transcript?: TranscriptTurn[]; requirements?: LeadRequirements };
  const turns = (body.transcript ?? []).slice(-200);
  const requirements = body.requirements ?? {};
  if (!turns.length) return NextResponse.json({ summary: heuristic(requirements, turns) });

  const transcript = turns
    .map((t) => `${t.role === 'agent' ? 'Elena' : 'Caller'}: ${String(t.text).slice(0, 600)}`)
    .join('\n');
  const prompt =
    'You are a real-estate sales manager reviewing a call between Elena (AI property advisor) and a buyer in India.\n' +
    'Write a CRM summary. Score the lead 0-100: hot (>=65) = clear budget + location + contact + visit/near-term; ' +
    'warm (35-64) = genuine interest but missing pieces; cold (<35) = browsing, no contact, or not interested.\n' +
    'Be factual — only what the caller actually said. Write in English.\n\n' +
    `Captured fields: ${JSON.stringify(requirements)}\n\nTranscript:\n${transcript}`;

  let lastError = '';
  for (const apiKey of geminiKeys()) {
    const ai = new GoogleGenAI({ apiKey });
    for (const model of SUMMARY_MODELS) {
      try {
        const res = await ai.models.generateContent({
          model,
          contents: prompt,
          config: { responseMimeType: 'application/json', responseSchema: SCHEMA, temperature: 0.2 },
        });
        const summary = JSON.parse(res.text ?? '{}') as CallSummary;
        summary.qualification.score = Math.max(0, Math.min(100, Math.round(summary.qualification.score)));
        return NextResponse.json({ summary });
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
        if (isKeyError(lastError) || isQuotaError(lastError)) break;
      }
    }
  }
  return NextResponse.json({ summary: heuristic(requirements, turns), note: lastError.slice(0, 200) });
}
