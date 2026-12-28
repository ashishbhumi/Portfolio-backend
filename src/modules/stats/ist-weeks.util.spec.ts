import { istDateKey, istWeekStart, lastIstWeeks } from './ist-weeks.util';

describe('IST week helpers', () => {
  it('finds Monday 00:00 IST', () => {
    // Wed 2026-12-30 10:00 IST
    const start = istWeekStart(new Date('2026-12-30T04:30:00Z'));
    expect(start.toISOString()).toBe('2026-12-27T18:30:00.000Z'); // Mon 28 Dec 00:00 IST
    expect(istDateKey(start)).toBe('2026-12-28');
  });

  it('treats Sunday late night IST as the same week, Monday 00:10 IST as the next', () => {
    expect(istDateKey(istWeekStart(new Date('2027-01-03T18:00:00Z')))).toBe('2026-12-28'); // Sun 23:30 IST
    expect(istDateKey(istWeekStart(new Date('2027-01-03T18:40:00Z')))).toBe('2027-01-04'); // Mon 00:10 IST
  });

  it('lists 8 weeks oldest first', () => {
    const weeks = lastIstWeeks(new Date('2026-12-30T04:30:00Z'), 8).map(istDateKey);
    expect(weeks).toHaveLength(8);
    expect(weeks[0]).toBe('2026-11-09');
    expect(weeks[7]).toBe('2026-12-28');
  });
});
