/**
 * Shared types for the Elena voice agent: the live call client, the tool
 * executor, the API routes and the CRM views all speak these.
 */

export type OpeningLanguage = 'hindi' | 'hinglish' | 'english';

export type CallState =
  | 'idle'
  | 'connecting'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'reconnecting'
  | 'ended'
  | 'error';

export type Intent = 'buy' | 'invest' | 'rent' | 'just_browsing' | 'not_interested' | 'unknown';
export type Purpose = 'self_use' | 'investment' | 'both' | 'unknown';
export type Timeline = 'immediate' | '1_3_months' | '3_6_months' | '6_12_months' | 'beyond_12_months' | 'unknown';
export type PropertyKind = 'apartment' | 'villa' | 'plot' | 'independent_house' | 'commercial' | 'unknown';

/** Everything Elena tries to qualify during a call. */
export interface LeadRequirements {
  name?: string;
  phone?: string;
  email?: string;
  intent?: Intent;
  preferredCities?: string[];
  preferredLocations?: string[];
  propertyType?: PropertyKind;
  configurations?: string[];
  budgetMinInr?: number;
  budgetMaxInr?: number;
  purpose?: Purpose;
  timeline?: Timeline;
  financing?: 'loan' | 'self_funded' | 'unknown';
  notes?: string;
  interestedPropertyIds?: string[];
  siteVisitRequested?: boolean;
  /** In the caller's own words — "Saturday morning", "17 tareekh ko". */
  siteVisitPreference?: string;
  callbackPreference?: string;
}

export type TranscriptRole = 'agent' | 'customer';

export interface TranscriptTurn {
  id: string;
  role: TranscriptRole;
  text: string;
  /** ms since call start */
  at: number;
  languageCode?: string;
  /** true while the model is still streaming this turn */
  partial?: boolean;
}

export interface ToolInvocation {
  id: string;
  name: string;
  args: Record<string, unknown>;
  result?: unknown;
  at: number;
}

export interface CallSummary {
  headline: string;
  summary: string;
  languagesUsed: string[];
  qualification: { score: number; band: 'hot' | 'warm' | 'cold'; reasoning: string };
  objections: string[];
  nextAction: string;
  groundedness?: GroundednessReport;
  sentiment?: SentimentTrajectory;
  /** Which model wrote it, or "rules" for the offline fallback. */
  source?: string;
}

export type ClaimVerdict = 'grounded' | 'unsupported' | 'contradicted' | 'unverifiable';

export interface FactClaim {
  quote: string;
  claim: string;
  kind: 'price' | 'possession' | 'distance' | 'amenity' | 'rera' | 'availability' | 'market_rate' | 'other';
  propertyId?: string;
  verdict: ClaimVerdict;
  evidence?: string;
  note?: string;
}

/** Elena's spoken facts checked against the catalogue after the call. */
export interface GroundednessReport {
  claims: FactClaim[];
  grounded: number;
  unsupported: number;
  contradicted: number;
  /** 0–100: grounded share of checkable claims (unsupported counts half). */
  score: number;
}

export type SentimentLabel = 'engaged' | 'neutral' | 'hesitant' | 'annoyed' | 'disengaged';

/** How the caller's engagement moved across the call — the shape, not one end-of-call label. */
export interface SentimentTrajectory {
  points: { turnIndex: number; label: SentimentLabel; score: number }[];
  drift: number;
  opening: SentimentLabel;
  closing: SentimentLabel;
  note: string;
}

export interface HandoffRequest {
  reason: string;
  urgency: 'now' | 'callback';
  preferredTime?: string;
}
