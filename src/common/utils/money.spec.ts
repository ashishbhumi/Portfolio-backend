import { formatInr, fromPaise, toPaise } from './money';
import { slugify } from './slug';

describe('money', () => {
  it('converts rupees ↔ paise without float drift', () => {
    expect(toPaise(40000)).toBe(4_000_000);
    expect(toPaise(19.99)).toBe(1999);
    expect(fromPaise(250_000_00)).toBe(250_000);
  });

  it('formats with Indian grouping', () => {
    expect(formatInr(2_50_000_00)).toBe('₹2,50,000');
  });
});

describe('slugify', () => {
  it('makes url-safe slugs', () => {
    expect(slugify('Fleetpilot — Ops & Fleet!')).toBe('fleetpilot-ops-and-fleet');
    expect(slugify('  Café Déjà Vu ')).toBe('cafe-deja-vu');
  });
});
