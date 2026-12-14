import type { Property } from '../types';

/**
 * The text each listing is embedded as for semantic search.
 *
 * Prose rather than a field dump: the queries it has to match are prose too
 * ("quiet area for my parents", "near the IT park"), and a sentence about the
 * metro station and the park next door embeds far closer to that than JSON.
 */
export function propertyDocument(p: Property): string {
  const near = (p.nearbyPlaces ?? []).map((n) => `${n.name} (${n.icon}, ${n.distance})`).join(', ');
  return [
    `${p.title} is a ${p.bhk ? `${p.bhk}BHK ` : ''}${p.type.toLowerCase()} in ${p.location}, ${p.city}, by ${p.builder}.`,
    `Price ${p.priceLabel} (₹${p.pricePerSqft.toLocaleString('en-IN')} per sq ft), ${p.area} sq ft. Status: ${p.status}.`,
    `Floor ${p.floor}, ${p.facing} facing, ${p.parking} parking.`,
    p.description,
    `Amenities: ${p.amenities.join(', ')}.`,
    near ? `Nearby: ${near}.` : '',
    p.nriEligible ? 'Suitable for NRI buyers.' : '',
  ]
    .filter(Boolean)
    .join(' ');
}

/** Places in India a caller might name that are NOT in the catalogue, for the geography gate. */
export const OTHER_INDIAN_PLACES = [
  'kolkata', 'calcutta', 'ahmedabad', 'surat', 'jaipur', 'lucknow', 'kanpur', 'nagpur', 'indore', 'bhopal',
  'patna', 'vadodara', 'ludhiana', 'agra', 'nashik', 'rajkot', 'varanasi', 'goa', 'chandigarh', 'mohali',
  'kochi', 'cochin', 'trivandrum', 'thiruvananthapuram', 'coimbatore', 'madurai', 'mysore', 'mysuru',
  'mangalore', 'visakhapatnam', 'vizag', 'vijayawada', 'bhubaneswar', 'guwahati', 'dehradun', 'raipur',
  'ranchi', 'amritsar', 'jodhpur', 'udaipur', 'shimla', 'manali', 'srinagar', 'jammu', 'nainital', 'rishikesh',
  'dubai', 'london', 'singapore',
];
