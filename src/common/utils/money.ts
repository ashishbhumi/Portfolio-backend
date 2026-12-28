/**
 * Money is stored as integer paise (₹1 = 100 paise) to avoid floating-point errors.
 * USD prices are whole dollars.
 */
export function toPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function fromPaise(paise: number): number {
  return paise / 100;
}

/** ₹2,50,000 (Indian digit grouping). */
export function formatInr(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(fromPaise(paise));
}
