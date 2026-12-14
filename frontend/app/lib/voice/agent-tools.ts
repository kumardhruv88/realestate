import { Type, type FunctionDeclaration } from '@google/genai';
import { CATALOGUE, cityMatches, formatInr, getProperty, locationMatches, priceTrend, searchCatalogue, type SearchArgs } from './catalogue';
import type { HandoffRequest, LeadRequirements } from './types';

/**
 * Function declarations handed to the Gemini Live session, plus the executor.
 *
 * Everything except the live market lookup runs synchronously in the browser
 * with no network: a 300 ms round-trip inside a tool call is audible on a voice
 * call as a stall. Persistence happens outside, from the state patches the
 * executor returns.
 */


export const AGENT_FUNCTION_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'update_lead_requirements',
    description:
      'Record or update what you have learned about the caller. Call this EVERY time you learn something new — ' +
      'name, phone, budget, city, locality, BHK, timeline, purpose. Send only the fields that changed. Calling it ' +
      'many times during the call is expected. If the caller revises an answer, call again with the new value.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: "Caller's full name as they said it." },
        phone: { type: Type.STRING, description: 'Contact number, digits only, e.g. 9810012345.' },
        email: { type: Type.STRING },
        intent: { type: Type.STRING, enum: ['buy', 'invest', 'rent', 'just_browsing', 'not_interested', 'unknown'] },
        preferredCities: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'e.g. ["Noida"], ["Bangalore"].' },
        preferredLocations: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Sectors or localities, e.g. ["Sector 135"], ["Whitefield"].',
        },
        propertyType: { type: Type.STRING, enum: ['apartment', 'villa', 'plot', 'independent_house', 'commercial', 'unknown'] },
        configurations: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'e.g. ["2BHK", "3BHK"] or ["plot"].' },
        budgetMinInr: { type: Type.NUMBER, description: 'Lower bound in RUPEES. 1 crore = 10000000, 75 lakh = 7500000.' },
        budgetMaxInr: { type: Type.NUMBER, description: 'Upper bound in RUPEES. If they give one figure, set min and max to it.' },
        purpose: { type: Type.STRING, enum: ['self_use', 'investment', 'both', 'unknown'] },
        timeline: { type: Type.STRING, enum: ['immediate', '1_3_months', '3_6_months', '6_12_months', 'beyond_12_months', 'unknown'] },
        financing: { type: Type.STRING, enum: ['loan', 'self_funded', 'unknown'] },
        notes: { type: Type.STRING, description: 'Anything the human sales team should know — objections, family, urgency.' },
      },
    },
  },
  {
    name: 'search_properties',
    description:
      'Find listings from the Elena catalogue that fit the caller. Call this BEFORE recommending anything, and again ' +
      'whenever they change budget, city, locality or BHK. Returns matches ranked by fit with reasons and caveats. ' +
      'The listings also appear on the caller\'s screen as cards.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        cities: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'e.g. ["Noida"], ["Mumbai"].' },
        locations: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Localities, e.g. ["Sector 76"].' },
        budgetMinInr: { type: Type.NUMBER, description: 'In rupees.' },
        budgetMaxInr: { type: Type.NUMBER, description: 'In rupees.' },
        bedrooms: { type: Type.ARRAY, items: { type: Type.NUMBER }, description: 'BHK counts, e.g. [2, 3].' },
        propertyType: { type: Type.STRING, enum: ['apartment', 'villa', 'plot', 'independent_house', 'commercial', 'unknown'] },
        showMore: { type: Type.BOOLEAN, description: 'True when the caller wants different options than those already shown.' },
      },
    },
  },
  {
    name: 'get_property_details',
    description:
      'The full fact sheet for one listing: price, price per sq ft, carpet area, floor, facing, parking, age, ' +
      'amenities, nearby metro/schools/hospitals with distances, 24-month price trend, builder, RERA, room-by-room ' +
      'tour notes and the advisor name. Call this whenever the caller asks anything specific about a property.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        propertyId: { type: Type.STRING, description: 'The id from a search result, e.g. prop-002.' },
      },
      required: ['propertyId'],
    },
  },
  {
    name: 'compare_properties',
    description: 'Side-by-side comparison of two to four listings — price, ₹/sq ft, size, status, builder, amenities.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        propertyIds: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Ids from search results.' },
      },
      required: ['propertyIds'],
    },
  },
  {
    name: 'find_properties_by_description',
    description:
      'Semantic search: find listings that match what the caller described in their own words when there are no ' +
      'hard filters — "quiet area for my parents", "near an IT park", "good rental income", "metro ke paas", ' +
      '"school nearby for kids". Pass their words (translated to English if needed). Returns up to 3 matches.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        description: { type: Type.STRING, description: "The caller's requirement in plain words." },
      },
      required: ['description'],
    },
  },
  {
    name: 'get_market_prices',
    description:
      'Indicative market-rate bands for a city or locality — ₹ per sq ft for flats, ₹ per sq yard / sq ft for plots ' +
      'and land, plus the trend. Use it when Google Search gave nothing usable. Holding line first.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        city: { type: Type.STRING },
        locality: { type: Type.STRING, description: 'Sector or neighbourhood, if named.' },
        propertyType: { type: Type.STRING, enum: ['apartment', 'villa', 'plot', 'land', 'commercial', 'independent_house'] },
      },
      required: ['city'],
    },
  },
  {
    name: 'schedule_site_visit',
    description:
      'Book a site visit once the caller has agreed to one. Read their name and number back to confirm BEFORE ' +
      'calling this. preferredTime is their own words ("Saturday morning", "17 tareekh ko") — never invent one.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        propertyId: { type: Type.STRING, description: 'The id from a search result.' },
        name: { type: Type.STRING },
        phone: { type: Type.STRING },
        preferredTime: { type: Type.STRING },
      },
      required: ['propertyId', 'name', 'phone', 'preferredTime'],
    },
  },
  {
    name: 'transfer_to_human',
    description:
      'Hand the caller to a human property advisor the moment they ask for a person, or raise something you may ' +
      'not decide — a discount, a specific unit or floor, loan approval, a legal question.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        reason: { type: Type.STRING, description: 'One line for the human picking it up.' },
        urgency: { type: Type.STRING, enum: ['now', 'callback'] },
        callbackTime: { type: Type.STRING, description: "Their own words, only if they named a time." },
      },
      required: ['reason', 'urgency'],
    },
  },
  {
    name: 'end_call',
    description: 'Hang up. Call ONLY after you have spoken your closing line and nothing is pending.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        outcome: {
          type: Type.STRING,
          enum: ['qualified_lead', 'site_visit_booked', 'callback_requested', 'not_interested', 'wrong_number', 'call_back_later', 'abusive'],
        },
        reason: { type: Type.STRING, description: 'One line for the CRM.' },
        callbackTime: { type: Type.STRING },
      },
      required: ['outcome'],
    },
  },
];

export interface ToolExecutionResult {
  /** Sent back to the model as the function response. */
  response: Record<string, unknown>;
  /** Fields to merge into the live lead record. */
  requirementsPatch?: Partial<LeadRequirements>;
  /** Listings to show on screen as cards. */
  showPropertyIds?: string[];
  endCall?: { outcome: string; reason?: string };
  handoff?: HandoffRequest;
}

/** Placeholder answers the model writes instead of leaving a field empty. */
const NON_ANSWERS = new Set(['unknown', 'none', 'n/a', 'na', 'not specified', 'not mentioned', 'null', '-', 'tbd']);

function clean(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const t = raw.trim();
  return !t || NON_ANSWERS.has(t.toLowerCase()) ? undefined : t;
}

function propertySummary(id: string) {
  const p = getProperty(id);
  if (!p) return undefined;
  return {
    propertyId: p.id,
    title: p.title,
    location: p.location,
    price: p.priceLabel,
    pricePerSqft: `₹${p.pricePerSqft.toLocaleString('en-IN')}`,
    bhk: `${p.bhk}BHK`,
    areaSqft: p.area,
    type: p.type,
    status: p.status,
    builder: p.builder,
  };
}

/** What the running call knows, passed into every tool. */
export interface ToolContext {
  shownIds: string[];
  /** The lead as captured so far — echoed back so it survives context trimming. */
  requirements?: Partial<LeadRequirements>;
}

/** Compact one-line view of the lead: every non-empty field, nothing else. */
function leadSoFar(r: Partial<LeadRequirements>): string {
  return Object.entries(r)
    .filter(([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length))
    .map(([k, v]) => `${k}=${Array.isArray(v) ? v.join('/') : String(v)}`)
    .join('; ');
}

export function executeAgentTool(
  name: string,
  rawArgs: Record<string, unknown>,
  ctx: ToolContext = { shownIds: [] },
): ToolExecutionResult {
  const args = rawArgs ?? {};

  switch (name) {
    case 'update_lead_requirements': {
      const patch: Partial<LeadRequirements> = {};
      for (const [k, v] of Object.entries(args)) {
        if (v === undefined || v === null || v === '' || v === 'unknown') continue;
        if (Array.isArray(v) && v.length === 0) continue;
        (patch as Record<string, unknown>)[k] = v;
      }
      return {
        response: {
          ok: true,
          saved: Object.keys(patch),
          // Older turns are trimmed from her context on long calls; this keeps the facts in view.
          leadSoFar: leadSoFar({ ...(ctx.requirements ?? {}), ...patch }),
          note: 'Saved to CRM. Do not read this back to the caller.',
        },
        requirementsPatch: patch,
      };
    }

    case 'search_properties': {
      const a: SearchArgs = {
        cities: args.cities as string[] | undefined,
        locations: args.locations as string[] | undefined,
        budgetMinInr: args.budgetMinInr as number | undefined,
        budgetMaxInr: args.budgetMaxInr as number | undefined,
        bedrooms: (args.bedrooms as number[] | undefined)?.map(Number).filter((n) => !Number.isNaN(n)),
        propertyType: args.propertyType as string | undefined,
        excludeIds: args.showMore ? ctx.shownIds : undefined,
      };
      const { ranked } = searchCatalogue(a);
      const wantedCities = a.cities?.length ? a.cities.join('/') : undefined;
      const wantedPlaces = a.locations?.length ? a.locations.join('/') : undefined;
      const inCity = (r: (typeof ranked)[number]) => !a.cities?.length || a.cities.some((c) => cityMatches(r.p, c));
      const inPlace = (r: (typeof ranked)[number]) => !a.locations?.length || a.locations.some((l) => locationMatches(r.p, l));
      // Hard filters, never soft scores: a Chennai flat is not an answer to a Noida caller,
      // and Sector 76 is not an answer to someone who asked for Sector 62.
      const cityHits = ranked.filter(inCity);
      const placeHits = cityHits.filter(inPlace);
      const fits = placeHits.filter((r) => r.score > 0);
      const shown = fits.slice(0, 3);

      const where = wantedPlaces ? `${wantedPlaces}${wantedCities ? `, ${wantedCities}` : ''}` : wantedCities;
      const checkOnline =
        `Do NOT pitch any other locality or city from our listings. Say "Main online check karke batati hoon" and ` +
        `straight away use Google Search for current listings and rates in ${where ?? 'that area'} — e.g. ` +
        `"${a.bedrooms?.[0] ? `${a.bedrooms[0]}BHK ` : ''}flat ${where ?? ''} price 99acres magicbricks housing.com". ` +
        'Quote 2–3 concrete findings (project names or price ranges) as "online portals ke hisaab se", clearly as ' +
        'third-party listings we have not verified. Then take the requirement down for the team. Offer our nearby ' +
        'listings ONLY if the caller asks for alternatives.';

      let guidance: string;
      if (fits.length) {
        guidance =
          'The cards are on the caller\'s screen. Recommend the top match first with two or three concrete reasons ' +
          '(price, size, location advantage). Offer the next one only if the first does not land.';
      } else if (!cityHits.length) {
        guidance = `We have no listing in ${wantedCities}. ${checkOnline}`;
      } else if (!placeHits.length) {
        guidance = `We have no listing in ${wantedPlaces} itself. ${checkOnline}`;
      } else {
        guidance =
          `We have listings in ${where} but none fit the budget/BHK asked. Say so in one line, ask if they can flex ` +
          `budget or BHK, or offer to check online portals for ${where} (Google Search) — do not pitch other areas.`;
      }

      return {
        response: {
          matchCount: fits.length,
          guidance,
          ...(cityHits.length && !placeHits.length
            ? { otherLocalitiesWeCover: Array.from(new Set(cityHits.map((r) => r.p.location))).slice(0, 4), useOnlyIfCallerAsksForAlternatives: true }
            : {}),
          results: shown.map(({ p, score, reasons, caveats }) => ({
            ...propertySummary(p.id),
            fitScore: score,
            whyItFits: reasons,
            caveats,
            topAmenities: p.amenities.slice(0, 4),
            nearest: p.nearbyPlaces[0] ? `${p.nearbyPlaces[0].name} — ${p.nearbyPlaces[0].distance}` : undefined,
          })),
        },
        showPropertyIds: shown.map((r) => r.p.id),
        requirementsPatch: fits.length ? { interestedPropertyIds: [fits[0].p.id] } : undefined,
      };
    }

    case 'get_property_details': {
      const p = getProperty(String(args.propertyId ?? ''));
      if (!p) {
        return {
          response: {
            error: 'No such listing.',
            guidance: 'Do not invent details. Tell the caller you will confirm and get back.',
          },
        };
      }
      return {
        response: {
          ...propertySummary(p.id),
          description: p.description,
          floor: p.floor,
          facing: p.facing,
          parking: `${p.parking} covered`,
          age: p.age,
          rera: p.rera,
          reraNote: 'Demo registration number — say it is on the brochure, do not claim you verified it.',
          verifiedListing: p.verified,
          nriEligible: p.nriEligible ?? false,
          amenities: p.amenities,
          nearby: p.nearbyPlaces.map((n) => `${n.name} (${n.icon}) — ${n.distance}`),
          priceTrend24m: priceTrend(p),
          rooms: p.tourRooms?.map((r) => ({ room: r.room, areaSqft: r.area_sqft, notes: r.narration_hi })),
          // Name only: a broker's personal number is not hers to read out on a call.
          advisor: p.broker?.name,
          contactPolicy: 'Never give out the advisor\'s number. Offer a callback from them instead.',
          emiHint: `Approx EMI on 80% loan at 8.5% for 20 years: ${formatInr(Math.round(emi(p.price * 0.8, 8.5, 20)))} per month`,
          guidance:
            'Answer only what was asked — pick the two or three facts that matter to this caller. Do not read the sheet out.',
        },
        showPropertyIds: [p.id],
        requirementsPatch: { interestedPropertyIds: [p.id] },
      };
    }

    case 'compare_properties': {
      const ids = ((args.propertyIds as string[]) ?? []).filter((id) => getProperty(id)).slice(0, 4);
      if (ids.length < 2) return { response: { error: 'Need at least two valid propertyIds from search_properties.' } };
      return {
        response: {
          comparison: ids.map((id) => {
            const p = getProperty(id)!;
            return { ...propertySummary(id), amenities: p.amenities.slice(0, 6), priceTrend24m: priceTrend(p) };
          }),
          guidance: 'Give the one or two differences that matter for this caller, then ask which way they lean.',
        },
        showPropertyIds: ids,
      };
    }

    case 'schedule_site_visit': {
      const p = getProperty(String(args.propertyId ?? ''));
      const when = clean(args.preferredTime);
      return {
        response: {
          ok: true,
          confirmation: `Site visit request noted for ${p?.title ?? 'the property'}${when ? ` — ${when}` : ''}.`,
          broker: p?.broker?.name,
          guidance:
            'Confirm the day/time back in one line, say the broker will call to confirm and the location pin comes on ' +
            'WhatsApp, then move to closing.',
        },
        requirementsPatch: {
          siteVisitRequested: true,
          siteVisitPreference: when,
          name: clean(args.name),
          phone: clean(args.phone)?.replace(/[^\d+]/g, ''),
          interestedPropertyIds: p ? [p.id] : undefined,
        },
        showPropertyIds: p ? [p.id] : undefined,
      };
    }

    case 'transfer_to_human': {
      const reason = String(args.reason ?? 'Caller asked for a human');
      const urgency = args.urgency === 'now' ? 'now' : 'callback';
      const callbackTime = urgency === 'callback' ? clean(args.callbackTime) : undefined;
      return {
        response: {
          ok: true,
          guidance:
            urgency === 'now'
              ? 'Tell them a senior advisor will join / call right away. Do not pitch again.'
              : callbackTime
                ? `Confirm the callback "${callbackTime}" in one line, then close.`
                : 'Say an advisor will call back, ask what time suits them, then close.',
        },
        requirementsPatch: { notes: `Asked for a human: ${reason}`, callbackPreference: callbackTime },
        handoff: { reason, urgency, preferredTime: callbackTime },
      };
    }

    case 'end_call': {
      const outcome = String(args.outcome ?? 'qualified_lead');
      const reason = clean(args.reason);
      const callbackTime = /callback|call_back/.test(outcome) ? clean(args.callbackTime) : undefined;
      return {
        response: { ok: true, note: 'Call is ending.' },
        requirementsPatch: reason || callbackTime ? { notes: reason, callbackPreference: callbackTime } : undefined,
        endCall: { outcome, reason },
      };
    }

    default:
      return { response: { error: `Unknown tool "${name}".` } };
  }
}

function emi(principal: number, ratePct: number, years: number) {
  const r = ratePct / 12 / 100;
  const n = years * 12;
  return (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
}

/** Async boundary: the one tool that has to reach the network. */
export async function runAgentTool(
  name: string,
  rawArgs: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolExecutionResult> {
  if (name === 'find_properties_by_description') {
    const body = await postJson('/api/semantic-search', { description: String(rawArgs?.description ?? '') }, 8000);
    if (!body) return { response: { error: 'Semantic search timed out.', guidance: 'Use search_properties instead.' } };
    const ids = ((body.results as { propertyId: string }[] | undefined) ?? []).map((r) => r.propertyId);
    return { response: body, showPropertyIds: ids.slice(0, 3), ...(ids[0] ? { requirementsPatch: { interestedPropertyIds: [ids[0]] } } : {}) };
  }
  if (name === 'get_market_prices') {
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 15000);
      const res = await fetch('/api/market-prices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(rawArgs ?? {}),
        signal: ctl.signal,
      });
      clearTimeout(timer);
      const body = await res.json().catch(() => ({}));
      return { response: body as Record<string, unknown> };
    } catch {
      return {
        response: {
          error: 'Live market lookup timed out.',
          guidance: 'Say you will send the latest rates on WhatsApp. Do not guess a number.',
        },
      };
    }
  }
  return executeAgentTool(name, rawArgs, ctx);
}

async function postJson(url: string, payload: unknown, timeoutMs: number): Promise<Record<string, unknown> | undefined> {
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), timeoutMs);
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctl.signal,
    });
    clearTimeout(timer);
    return (await res.json().catch(() => ({}))) as Record<string, unknown>;
  } catch {
    return undefined;
  }
}

/** Later values win, but a later empty value never clears an earlier one. List fields union. */
export function mergeRequirements(base: LeadRequirements, patch: Partial<LeadRequirements> | undefined): LeadRequirements {
  if (!patch) return base;
  const next: LeadRequirements = { ...base };
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined || v === null || v === '') continue;
    if (Array.isArray(v)) {
      if (!v.length) continue;
      const prev = (next as Record<string, unknown>)[k];
      // interestedPropertyIds tracks the latest focus, not a union.
      (next as Record<string, unknown>)[k] =
        k === 'interestedPropertyIds' ? v : Array.isArray(prev) ? Array.from(new Set([...prev, ...v])) : v;
      continue;
    }
    if (k === 'notes' && typeof v === 'string' && next.notes && !next.notes.includes(v)) {
      next.notes = `${next.notes} · ${v}`;
      continue;
    }
    (next as Record<string, unknown>)[k] = v;
  }
  return next;
}
