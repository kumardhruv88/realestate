export function formatPrice(price: number): string {
  if (price >= 10000000) {
    return `₹${(price / 10000000).toFixed(1)} Cr`;
  }
  if (price >= 100000) {
    return `₹${(price / 100000).toFixed(0)} Lakhs`;
  }
  return `₹${price.toLocaleString('en-IN')}`;
}

export function formatArea(area: number): string {
  return `${area.toLocaleString('en-IN')} sq.ft.`;
}

export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}
