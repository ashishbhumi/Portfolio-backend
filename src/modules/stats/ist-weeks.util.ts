const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 86_400_000;

/** Monday 00:00 IST of the week containing `date`, as a UTC instant. */
export function istWeekStart(date: Date): Date {
  const ist = new Date(date.getTime() + IST_OFFSET_MS); // read IST wall-clock with UTC getters
  const daysSinceMonday = (ist.getUTCDay() + 6) % 7;
  const midnightIst = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate());
  return new Date(midnightIst - daysSinceMonday * DAY_MS - IST_OFFSET_MS);
}

/** "YYYY-MM-DD" of an instant in IST. */
export function istDateKey(date: Date): string {
  return new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/** The last `count` week starts (Monday IST), oldest first, ending with the current week. */
export function lastIstWeeks(now: Date, count: number): Date[] {
  const current = istWeekStart(now).getTime();
  return Array.from({ length: count }, (_, i) => new Date(current - (count - 1 - i) * 7 * DAY_MS));
}
