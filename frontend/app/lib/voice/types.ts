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
}

export interface HandoffRequest {
  reason: string;
  urgency: 'now' | 'callback';
  preferredTime?: string;
}
