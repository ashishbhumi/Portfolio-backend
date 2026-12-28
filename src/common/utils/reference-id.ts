import { randomInt } from 'node:crypto';

/** Year in India (IST), so references roll over at midnight IST on 1 Jan. */
export function istYear(date = new Date()): number {
  return Number(
    new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', year: 'numeric' }).format(date),
  );
}

/** BRF-2026-0142 */
export function formatReference(year: number, seq: number): string {
  return `BRF-${year}-${String(seq).padStart(4, '0')}`;
}

/** Looks real but is never stored: returned to bots that fill the honeypot. */
export function fakeReference(): string {
  return formatReference(istYear(), randomInt(100, 9999));
}

export const REFERENCE_PATTERN = /\bBRF-\d{4}-\d{4,}\b/;
