// Local storage view history â€” tracks recently viewed properties

import { Property } from './types';

const KEY = 'elena_viewed';
const MAX = 10;

export function trackPropertyView(property: Property): void {
  if (typeof window === 'undefined') return;
  try {
    const existing: Property[] = JSON.parse(localStorage.getItem(KEY) || '[]');
    // Remove if already exists, then prepend
    const filtered = existing.filter(p => p.id !== property.id);
    const updated = [property, ...filtered].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
}

export function getViewHistory(): Property[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
}

export function clearViewHistory(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(KEY);
}
