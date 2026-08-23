import type { LeadScore, IntentSignal } from './types';

const WEIGHTS = {
  budgetSpecified: 20,
  locationSpecified: 15,
  bhkSpecified: 10,
  timelineUrgent: 25,
  priceNegotiating: 20,
  brokerContactRequested: 30,
  appointmentRequested: 35,
  returnVisitor: 15,
  questionsAboutLoan: 10,
  questionsAboutPossession: 15,
};

const SIGNAL_LABELS: Record<keyof IntentSignal, string> = {
  budgetSpecified: 'Budget specified',
  locationSpecified: 'Location specified',
  bhkSpecified: 'Configuration specified',
  timelineUrgent: 'Urgent timeline indicated',
  priceNegotiating: 'Price negotiation intent',
  brokerContactRequested: 'Broker contact requested',
  appointmentRequested: 'Site visit requested',
  returnVisitor: 'Return visitor',
  questionsAboutLoan: 'Home loan inquiry',
  questionsAboutPossession: 'Possession timeline inquiry',
};

const URGENT_WORDS = ['jaldi', 'urgent', 'asap', 'abhi', 'immediate', 'next month', 'shifting soon', 'moving', 'this month', 'iss mahine'];
const NEGOTIATE_WORDS = ['negotiate', 'negotiable', 'kam karo', 'discount', 'price kam', 'best price', 'final', 'offer'];
const BROKER_WORDS = ['broker', 'contact', 'number', 'call me', 'phone', 'reach out', 'connect me'];
const APPOINTMENT_WORDS = ['visit', 'appointment', 'site visit', 'dekhna hai', 'milna', 'come see', 'book visit', 'schedule'];
const LOAN_WORDS = ['loan', 'emi', 'home loan', 'mortgage', 'bank', 'finance', 'financing', 'interest rate'];
const POSSESSION_WORDS = ['possession', 'handover', 'ready', 'when complete', 'kabhi milega', 'delivery'];

interface Message {
  role: string;
  content: string;
}

interface SessionData {
  isReturnVisitor?: boolean;
  city?: string;
  bhk?: number;
  budget?: number;
}

function detectSignals(messages: Message[], session: SessionData): IntentSignal {
  const allText = messages.map(m => m.content.toLowerCase()).join(' ');

  // Budget: any number with lakh/crore/L/Cr
  const budgetSpecified = /\d+\s*(lakh|lac|crore|cr\b|l\b)/.test(allText) || !!session.budget;

  // Location: known cities or sectors
  const locationSpecified = /noida|gurgaon|gurugram|delhi|mumbai|bangalore|bengaluru|pune|hyderabad|sector|locality|area/.test(allText) || !!session.city;

  // BHK config
  const bhkSpecified = /\d\s*bhk|\d\s*bedroom/.test(allText) || !!session.bhk;

  // Timeline urgency
  const timelineUrgent = URGENT_WORDS.some(w => allText.includes(w));

  // Price negotiation
  const priceNegotiating = NEGOTIATE_WORDS.some(w => allText.includes(w));

  // Broker contact
  const brokerContactRequested = BROKER_WORDS.some(w => allText.includes(w));

  // Appointment
  const appointmentRequested = APPOINTMENT_WORDS.some(w => allText.includes(w));

  // Return visitor
  const returnVisitor = !!session.isReturnVisitor;

  // Loan questions
  const questionsAboutLoan = LOAN_WORDS.some(w => allText.includes(w));

  // Possession questions
  const questionsAboutPossession = POSSESSION_WORDS.some(w => allText.includes(w));

  return {
    budgetSpecified,
    locationSpecified,
    bhkSpecified,
    timelineUrgent,
    priceNegotiating,
    brokerContactRequested,
    appointmentRequested,
    returnVisitor,
    questionsAboutLoan,
    questionsAboutPossession,
  };
}

export function scoreIntent(messages: Message[], session: SessionData = {}): LeadScore {
  const signals = detectSignals(messages, session);

  let score = 0;
  const triggeredSignals: string[] = [];

  (Object.keys(signals) as (keyof IntentSignal)[]).forEach(key => {
    if (signals[key]) {
      score += WEIGHTS[key];
      triggeredSignals.push(SIGNAL_LABELS[key]);
    }
  });

  // Cap at 100
  score = Math.min(100, score);

  const label: LeadScore['label'] = score <= 30 ? 'cold' : score <= 65 ? 'warm' : 'hot';
  const color = label === 'cold' ? '#6B6560' : label === 'warm' ? '#D4922A' : '#B5481A';

  return { score, label, color, signals: triggeredSignals };
}

export type { LeadScore };
