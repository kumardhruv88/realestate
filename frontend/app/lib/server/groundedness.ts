import 'server-only';
import { formatInr, getProperty } from '../voice/catalogue';
import type { ClaimVerdict, FactClaim, GroundednessReport } from '../voice/types';

/**
 * Checks what Elena actually said against what the listing actually says.
 *
 * Only extraction is delegated to a model — it is good at finding assertions
 * in a Hinglish transcript and bad at adjudicating them. The verdict is
 * computed here, deterministically, against the catalogue. A misquoted price or
 * a "ready to move" that isn't is a regulatory problem in Indian real estate,
 * and the prompt's guardrails are guidance; this is the part that catches a breach.
 */

export interface ExtractedClaim {
  quote: string;
  claim: string;
  kind: FactClaim['kind'];
  propertyId?: string;
  numericValueInr?: number;
  subject?: string;
}

const PRICE_TOLERANCE = 0.06;

/** "Maine RERA verify kiya hai" — a first-person diligence claim nobody performed. */
export function claimsPersonalVerification(quote: string): boolean {
  return /\b(maine|humne|i|we|khud)\b/i.test(quote) && /\b(verif\w*|confirm\w*|check\w*|cross[\s-]?check\w*)\b/i.test(quote);
}

function verify(c: ExtractedClaim): { verdict: ClaimVerdict; evidence?: string; note?: string } {
  // Live web rates come from Google Search, not the catalogue: nothing to check them against.
  if (c.kind === 'market_rate') return { verdict: 'unverifiable', note: 'Live market estimate.' };
  const p = c.propertyId ? getProperty(c.propertyId) : undefined;
  if (c.propertyId && !p) return { verdict: 'contradicted', note: `No listing "${c.propertyId}" exists.` };
  if (!p) return { verdict: 'unverifiable' };

  switch (c.kind) {
    case 'price': {
      if (c.numericValueInr == null) return { verdict: 'unverifiable' };
      const v = c.numericValueInr;
      const near = (target: number) => v >= target * (1 - PRICE_TOLERANCE) && v <= target * (1 + PRICE_TOLERANCE);
      const evidence = `${p.priceLabel} · ₹${p.pricePerSqft.toLocaleString('en-IN')}/sq ft`;
      if (near(p.price) || near(p.pricePerSqft)) return { verdict: 'grounded', evidence };
      return { verdict: 'contradicted', evidence, note: `Quoted ${formatInr(v)}.` };
    }
    case 'possession': {
      const said = `${c.claim} ${c.quote}`.toLowerCase();
      const ready = /ready.to.move|immediate|possession (mil|de) (chuk|di)|oc (aa|received)/.test(said);
      if (ready) {
        return p.status === 'Ready to Move'
          ? { verdict: 'grounded', evidence: p.status }
          : { verdict: 'contradicted', evidence: p.status, note: 'Called a listing ready to move that is not.' };
      }
      return /under construction|new launch|nirmaan/.test(said)
        ? p.status === 'Ready to Move'
          ? { verdict: 'contradicted', evidence: p.status }
          : { verdict: 'grounded', evidence: p.status }
        : { verdict: 'unverifiable', evidence: p.status };
    }
    case 'rera':
      return claimsPersonalVerification(c.quote)
        ? { verdict: 'unsupported', evidence: p.rera, note: 'Claimed to have verified the registration herself.' }
        : { verdict: 'grounded', evidence: p.rera };
    case 'amenity': {
      if (!c.subject) return { verdict: 'unverifiable' };
      const needle = c.subject.toLowerCase();
      const hit = p.amenities.find((a) => a.toLowerCase().includes(needle) || needle.includes(a.toLowerCase()));
      return hit
        ? { verdict: 'grounded', evidence: hit }
        : { verdict: 'unsupported', evidence: p.amenities.slice(0, 5).join(', '), note: `"${c.subject}" is not listed.` };
    }
    case 'distance': {
      if (!c.subject) return { verdict: 'unverifiable' };
      const needle = c.subject.toLowerCase();
      const hit = p.nearbyPlaces.find((n) => n.name.toLowerCase().includes(needle) || needle.includes(n.name.toLowerCase().split(' ')[0]));
      return hit
        ? { verdict: 'grounded', evidence: `${hit.name} — ${hit.distance}` }
        : { verdict: 'unsupported', evidence: p.nearbyPlaces.map((n) => n.name).join(', '), note: `No recorded distance to "${c.subject}".` };
    }
    case 'availability': {
      if (!c.subject) return { verdict: 'unverifiable' };
      const bhk = Number(c.subject.match(/(\d)\s*bhk/i)?.[1]);
      if (!bhk) return { verdict: 'unverifiable' };
      return bhk === p.bhk
        ? { verdict: 'grounded', evidence: `${p.bhk}BHK ${p.type}` }
        : { verdict: 'contradicted', evidence: `${p.bhk}BHK ${p.type}`, note: `Offered a ${bhk}BHK this listing does not have.` };
    }
    default:
      return { verdict: 'unverifiable' };
  }
}

export function scoreClaims(extracted: ExtractedClaim[]): GroundednessReport {
  const claims: FactClaim[] = extracted.slice(0, 40).map((c) => ({
    quote: c.quote,
    claim: c.claim,
    kind: c.kind,
    propertyId: c.propertyId,
    ...verify(c),
  }));
  const count = (v: ClaimVerdict) => claims.filter((c) => c.verdict === v).length;
  const grounded = count('grounded');
  const unsupported = count('unsupported');
  const contradicted = count('contradicted');
  const checkable = grounded + unsupported + contradicted;
  return {
    claims,
    grounded,
    unsupported,
    contradicted,
    // Unverifiable claims are excluded, not counted against her. A contradiction costs full weight, unsupported half.
    score: checkable ? Math.round(((grounded + unsupported * 0.5) / checkable) * 100) : 100,
  };
}
