/**
 * Places a site-visit request — taken in the caller's own words — on a weekday.
 * Returns null when the words don't pin a day down ("jaldi", "next week",
 * "not mentioned"); those go to the "To confirm" column, because guessing a day
 * the buyer never gave is worse than admitting we don't know it.
 */

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export type Weekday = (typeof WEEKDAYS)[number];

const DAY_WORDS: [RegExp, Weekday][] = [
  [/\b(mon(day)?|somvar|somwar|सोमवार)\b|सोमवार/i, 'Mon'],
  [/\b(tue(s(day)?)?|mangal(var|war)?|मंगलवार)\b|मंगलवार/i, 'Tue'],
  [/\b(wed(nesday)?|budh(var|war)?|बुधवार)\b|बुधवार/i, 'Wed'],
  [/\b(thu(r(s(day)?)?)?|guru(var|war)|brihaspati(var|war)?|गुरुवार)\b|गुरुवार/i, 'Thu'],
  [/\b(fri(day)?|shukra(var|war)?|शुक्रवार)\b|शुक्रवार/i, 'Fri'],
  [/\b(sat(urday)?|shani(var|war)?|शनिवार)\b|शनिवार/i, 'Sat'],
  [/\b(sun(day)?|ravi(var|war)|itvar|itwar|रविवार)\b|रविवार/i, 'Sun'],
];

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

function weekdayOf(d: Date): Weekday {
  return WEEKDAYS[(d.getDay() + 6) % 7];
}

export function visitWeekday(text: string | undefined | null, requestedAt?: string | Date): Weekday | null {
  if (!text) return null;
  const t = text.toLowerCase();
  const base = requestedAt ? new Date(requestedAt) : new Date();
  if (Number.isNaN(base.getTime())) return null;

  for (const [re, day] of DAY_WORDS) if (re.test(t)) return day;
  if (/weekend/.test(t)) return 'Sat';

  // Relative days. "parson" is ambiguous (day before yesterday / after tomorrow)
  // but a visit is always ahead, so it means +2.
  if (/\b(aaj|today)\b|आज/.test(t)) return weekdayOf(base);
  if (/\b(kal|tomorrow)\b|कल/.test(t)) return weekdayOf(new Date(base.getTime() + 864e5));
  if (/\b(parson|parso|day after tomorrow)\b|परसों/.test(t)) return weekdayOf(new Date(base.getTime() + 2 * 864e5));

  // ISO dates from the booking form.
  const iso = t.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) return weekdayOf(new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])));

  // "25 November", "17th", "17 tareekh", "17 तारीख".
  const dm = t.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s*(?:tareekh|tarikh|tarik|तारीख)?\s*([a-z]{3,})?/);
  if (dm) {
    const day = Number(dm[1]);
    if (day >= 1 && day <= 31) {
      const mi = dm[2] ? MONTHS.indexOf(dm[2].slice(0, 3)) : -1;
      let d: Date;
      if (mi >= 0) {
        d = new Date(base.getFullYear(), mi, day);
        if (d.getTime() < base.getTime() - 864e5) d = new Date(base.getFullYear() + 1, mi, day);
      } else if (/tareekh|tarikh|tarik|तारीख|st\b|nd\b|rd\b|th\b/.test(t) || /^\s*\d{1,2}\s*$/.test(t)) {
        // A bare date means the next time that date comes round.
        d = new Date(base.getFullYear(), base.getMonth(), day);
        if (d.getTime() < base.getTime() - 864e5) d = new Date(base.getFullYear(), base.getMonth() + 1, day);
      } else {
        return null;
      }
      return weekdayOf(d);
    }
  }
  return null;
}

/** "Morning", "Afternoon", "Evening" — or the caller's words when nothing better. */
export function visitSlot(text: string | undefined | null): string {
  const t = (text ?? '').toLowerCase().trim();
  if (!t || /^(unknown|none|n\/?a|tbd|tbc|not (mentioned|specified|given)|-)$/.test(t)) return 'No time given';
  if (/morning|subah|सुबह|\b(9|10|11)\s*(am|baje)/.test(t)) return 'Morning';
  if (/afternoon|dopahar|dopeher|दोपहर|\b(12|1|2|3)\s*(pm|baje)/.test(t)) return 'Afternoon';
  if (/evening|shaam|sham|शाम|\b(4|5|6|7)\s*(pm|baje)/.test(t)) return 'Evening';
  if (/any ?time|kabhi bhi/.test(t)) return 'Any time';
  const raw = (text ?? '').trim();
  return raw.length > 26 ? `${raw.slice(0, 24)}…` : raw;
}
