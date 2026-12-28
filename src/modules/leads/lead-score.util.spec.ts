import { scoreLead } from './lead-score.util';

describe('scoreLead', () => {
  it.each([
    ['l', undefined, 'hot'],
    ['m', null, 'hot'],
    ['s', undefined, 'warm'],
    ['unsure', 'We need an MVP for a clinic app', 'warm'],
    ['unsure', '   ', 'cold'],
    ['unsure', undefined, 'cold'],
    ['xs', 'Small landing page', 'cold'],
  ] as const)('tier %s with message %p → %s', (tier, message, expected) => {
    expect(scoreLead(tier, message)).toBe(expected);
  });
});
