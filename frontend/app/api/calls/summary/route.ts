import { Type } from '@google/genai';
import { NextResponse } from 'next/server';
import { FAST_HTTP, TEXT_MODELS, rateLimit, withTextModel } from '../../../lib/server/gemini';
import { scoreClaims, type ExtractedClaim } from '../../../lib/server/groundedness';
import { getProperty } from '../../../lib/voice/catalogue';
import { leadFields } from '../../../lib/voice/lead-fields';
import { redactContacts } from '../../../lib/voice/safety';
import type { CallSummary, LeadRequirements, SentimentLabel, TranscriptTurn } from '../../../lib/voice/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * One request does the whole post-call read: CRM summary, lead score,
 * the caller's engagement trajectory, and every checkable fact Elena stated.
 * (Three separate passes would triple the tokens and the free-tier requests.)
 * Facts are then judged here against the catalogue, not by the model.
 */

/** Cheapest first: this is a bulk summarisation task, not reasoning. */
const SUMMARY_MODELS = [...TEXT_MODELS].reverse();
const MAX_TURNS = 120;
const MAX_CHARS_PER_TURN = 400;

const SCHEMA = {
  type: Type.OBJECT,
  properties: {
    headline: { type: Type.STRING },
    summary: { type: Type.STRING, description: '2–3 sentences.' },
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
    sentiment: {
      type: Type.OBJECT,
      properties: {
        points: {
          type: Type.ARRAY,
          description: "One reading per CALLER turn, in order.",
          items: {
            type: Type.OBJECT,
            properties: {
              turnIndex: { type: Type.NUMBER },
              label: { type: Type.STRING, enum: ['engaged', 'neutral', 'hesitant', 'annoyed', 'disengaged'] },
              score: { type: Type.NUMBER, description: '-1 cold to +1 warm' },
            },
            required: ['turnIndex', 'label', 'score'],
          },
        },
        note: { type: Type.STRING, description: 'One sentence: where the call turned and why.' },
      },
      required: ['points', 'note'],
    },
    claims: {
      type: Type.ARRAY,
      description: 'Every checkable factual assertion ELENA made about a listing or the market.',
      items: {
        type: Type.OBJECT,
        properties: {
          quote: { type: Type.STRING },
          claim: { type: Type.STRING, description: 'In plain English.' },
          kind: { type: Type.STRING, enum: ['price', 'possession', 'distance', 'amenity', 'rera', 'availability', 'market_rate', 'other'] },
          propertyId: { type: Type.STRING },
          numericValueInr: { type: Type.NUMBER, description: 'Price claims only, in rupees. 1.2 crore = 12000000.' },
          subject: { type: Type.STRING, description: 'Configuration (3BHK), amenity or place named.' },
        },
        required: ['quote', 'claim', 'kind'],
      },
    },
  },
  required: ['headline', 'summary', 'languagesUsed', 'qualification', 'objections', 'nextAction', 'sentiment', 'claims'],
};

/** Deterministic score from what was captured: used for empty calls and when every model is unavailable. */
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
    qualification: { score, band, reasoning: 'Rule-based score from fields captured, contact, visit, budget and timeline.' },
    objections: [],
    nextAction: req.siteVisitRequested ? 'Advisor to call and confirm the site visit.' : req.phone ? 'Call back with matching options.' : 'No contact captured — no follow-up possible.',
    source: 'rules',
  };
}

export async function POST(req: Request) {
  if (!rateLimit(req, 'summary', 12, 10 * 60 * 1000)) {
    return NextResponse.json({ error: 'Too many requests.' }, { status: 429 });
  }
  const body = (await req.json().catch(() => ({}))) as {
    transcript?: TranscriptTurn[];
    requirements?: LeadRequirements;
    shownIds?: string[];
  };
  const turns = (Array.isArray(body.transcript) ? body.transcript : [])
    .filter((t) => t && typeof t.text === 'string' && t.text.trim())
    .slice(-MAX_TURNS);
  const requirements = body.requirements ?? {};
  const callerTurns = turns.filter((t) => t.role === 'customer');

  // A call where the caller said one thing has nothing to summarise: don't spend a request on it.
  if (callerTurns.length < 2) return NextResponse.json({ summary: heuristic(requirements, turns) });

  // Only the listings this call touched — not the whole catalogue — so the model can attribute claims.
  const ids = Array.from(new Set([...(body.shownIds ?? []), ...(requirements.interestedPropertyIds ?? [])])).slice(0, 12);
  const listings = ids
    .map(getProperty)
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => `- ${p.id}: ${p.title}, ${p.location} · ${p.bhk}BHK ${p.type} · ${p.priceLabel}`)
    .join('\n');

  let callerIndex = -1;
  const transcript = turns
    .map((t) => {
      const who = t.role === 'agent' ? 'ELENA' : `CALLER#${++callerIndex}`;
      return `${who}: ${redactContacts(String(t.text)).slice(0, MAX_CHARS_PER_TURN)}`;
    })
    .join('\n');

  const prompt =
    'Review this call between Elena (AI property advisor) and a buyer in India. It may be Hindi, Hinglish or English.\n' +
    '1) CRM summary in English. Score 0–100: hot (>=65) clear budget + location + contact + visit or near-term; ' +
    'warm (35–64) genuine interest, missing pieces; cold (<35) browsing, no contact or not interested. Only what was said.\n' +
    '2) Sentiment: one reading per CALLER#n turn (turnIndex = n). Judge engagement, not politeness — short flat ' +
    '"haan theek hai" and stalling are disengagement.\n' +
    '3) Claims: every checkable fact ELENA asserted (price, possession/ready status, distance, amenity, RERA, BHK ' +
    'availability, live market rate). Attribute each to a listing id below using context even if she did not repeat ' +
    'the name. Skip pleasantries and opinions. Prices in rupees.\n\n' +
    `Listings discussed:\n${listings || '(none)'}\n\nCaptured fields: ${JSON.stringify(requirements)}\n\nCall:\n${transcript}`;

  const result = await withTextModel(async (ai, model) => {
    const res = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: SCHEMA,
        temperature: 0.2,
        maxOutputTokens: 2048,
        thinkingConfig: { thinkingBudget: 0 },
        httpOptions: FAST_HTTP,
      },
    });
    return res.text ? { text: res.text, model } : undefined;
  }, SUMMARY_MODELS);

  if (!result.value) {
    return NextResponse.json({ summary: heuristic(requirements, turns), note: (result.error ?? '').slice(0, 160) });
  }

  const raw = JSON.parse(result.value.text) as CallSummary & {
    claims?: ExtractedClaim[];
    sentiment?: { points?: { turnIndex: number; label: SentimentLabel; score: number }[]; note?: string };
  };
  const { claims, sentiment, ...rest } = raw;
  const points = (sentiment?.points ?? [])
    .map((p) => ({ ...p, score: Math.max(-1, Math.min(1, Number(p.score) || 0)) }))
    .sort((a, b) => a.turnIndex - b.turnIndex);

  const summary: CallSummary = {
    ...rest,
    qualification: { ...rest.qualification, score: Math.max(0, Math.min(100, Math.round(rest.qualification?.score ?? 0))) },
    groundedness: scoreClaims(claims ?? []),
    ...(points.length >= 2
      ? {
          sentiment: {
            points,
            drift: Number((points[points.length - 1].score - points[0].score).toFixed(2)),
            opening: points[0].label,
            closing: points[points.length - 1].label,
            note: sentiment?.note ?? '',
          },
        }
      : {}),
    source: result.value.model,
  };
  return NextResponse.json({ summary });
}
